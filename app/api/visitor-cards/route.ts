import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const IMAGE_TYPES = {
  "image/png": {
    prefix: "data:image/png;base64,",
    extension: "png",
  },
  "image/webp": {
    prefix: "data:image/webp;base64,",
    extension: "webp",
  },
  "image/jpeg": {
    prefix: "data:image/jpeg;base64,",
    extension: "jpg",
  },
} as const;
// Vercel 함수 요청 본문 한도가 4.5MB(base64 포함)라 그보다 작게 유지
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const BUCKET_NAME = process.env.SUPABASE_VISITOR_CARDS_BUCKET ?? "visitor-cards";

interface VisitorCardRecord {
  card_id: string;
  user_text: string;
  artwork_id: number;
  storage_url: string;
  created_at: string;
}

interface VisitorCardRow {
  id: string;
  user_text: string;
  artwork_id: number;
  storage_path?: string;
  storage_url: string;
  created_at: string;
}

function storagePathFromUrl(storageUrl: string) {
  const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
  const index = storageUrl.indexOf(marker);
  if (index === -1) return null;
  return storageUrl.slice(index + marker.length);
}

function resolveStoragePath(row: Pick<VisitorCardRow, "storage_path" | "storage_url">) {
  if (row.storage_path) return row.storage_path;
  return storagePathFromUrl(row.storage_url);
}

/** 전체 삭제는 전용 관리자 비밀번호로만 허용 (Supabase 관리자 키는 받지 않음) */
function isAuthorizedClearRequest(request: Request) {
  const secret = process.env.VISITOR_CARDS_ADMIN_SECRET;
  if (!secret || secret.length < 16) return false;
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return false;
  const token = Buffer.from(auth.slice(7));
  const expected = Buffer.from(secret);
  return token.length === expected.length && timingSafeEqual(token, expected);
}

async function listAllStoragePaths(
  supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>
) {
  const paths: string[] = [];

  async function walk(prefix = "") {
    const { data, error } = await supabase.storage.from(BUCKET_NAME).list(prefix, {
      limit: 1000,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) return;

    for (const item of data ?? []) {
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) {
        paths.push(fullPath);
      } else {
        await walk(fullPath);
      }
    }
  }

  await walk();
  return paths;
}

function toRecord(row: VisitorCardRow): VisitorCardRecord {
  return {
    card_id: row.id,
    user_text: row.user_text,
    artwork_id: row.artwork_id,
    storage_url: row.storage_url,
    created_at: row.created_at,
  };
}

/** 파일 앞부분(매직 바이트)이 실제로 선언한 이미지 형식인지 확인 */
function hasImageSignature(buffer: Buffer, contentType: keyof typeof IMAGE_TYPES) {
  switch (contentType) {
    case "image/png":
      return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/webp":
      return buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
    default:
      return false;
  }
}

function parseImageDataUrl(imageDataUrl: string) {
  const imageType = Object.entries(IMAGE_TYPES).find(([, config]) =>
    imageDataUrl.startsWith(config.prefix)
  );
  if (!imageType) return null;

  const [contentType, config] = imageType;
  const base64 = imageDataUrl.slice(config.prefix.length);
  if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return null;

  const buffer = Buffer.from(base64, "base64");
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) return null;
  if (!hasImageSignature(buffer, contentType as keyof typeof IMAGE_TYPES)) return null;

  return {
    buffer,
    contentType,
    extension: config.extension,
  };
}

function isValidUserText(value: string) {
  return /^[\p{L}\p{N}]{4}$/u.test(value);
}

function getTodayPath() {
  return new Date().toISOString().slice(0, 10);
}

async function uploadVisitorCardImage(
  supabase: NonNullable<ReturnType<typeof createSupabaseServerClient>>,
  storagePath: string,
  image: NonNullable<ReturnType<typeof parseImageDataUrl>>
) {
  const uploadOptions = {
    contentType: image.contentType,
    cacheControl: "31536000",
    upsert: false,
  };

  const uploadResult = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, image.buffer, uploadOptions);

  const statusCode = uploadResult.error
    ? "statusCode" in uploadResult.error
      ? uploadResult.error.statusCode
      : undefined
    : undefined;

  if (String(statusCode) !== "404") {
    return uploadResult;
  }

  const { error: bucketError } = await supabase.storage.createBucket(BUCKET_NAME, {
    public: true,
  });

  if (bucketError && !/already exists/i.test(bucketError.message)) {
    return uploadResult;
  }

  return supabase.storage.from(BUCKET_NAME).upload(storagePath, image.buffer, uploadOptions);
}

// ------------------------------------------------------------
// 전송 횟수 제한
// - 기기(쿠키) 기준으로 촘촘하게, IP 기준은 행사장 공용 와이파이를 고려해 넉넉하게.
// - DB(visitor_cards.device_id / ip_hash)로 세고, 컬럼이 아직 없으면
//   전체 전송량 제한 + 인스턴스 메모리 제한으로 대신한다.
// ------------------------------------------------------------
const DEVICE_COOKIE = "adoor_did";
const MINUTE = 60 * 1000;
const RATE_LIMITS = {
  deviceShort: { windowMs: 10 * MINUTE, max: 3 },
  deviceDaily: { windowMs: 24 * 60 * MINUTE, max: 10 },
  ip: { windowMs: 10 * MINUTE, max: 30 },
  global: { windowMs: 10 * MINUTE, max: 200 },
} as const;

type SupabaseServer = NonNullable<ReturnType<typeof createSupabaseServerClient>>;
type Limit = { windowMs: number; max: number };

let rateLimitColumnsMissing = false;
const memoryHits = new Map<string, number[]>();

function getDeviceId(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${DEVICE_COOKIE}=([a-f0-9-]{36})`));
  return match ? { id: match[1], isNew: false } : { id: crypto.randomUUID(), isNew: true };
}

function getIpHash(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  const salt = process.env.VISITOR_CARDS_IP_SALT ?? process.env.VISITOR_CARDS_ADMIN_SECRET ?? "adoor";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

function isMissingColumnError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" || /column .* does not exist|schema cache/i.test(error.message ?? "");
}

/** 인스턴스 메모리 기준 제한. 서버리스라 인스턴스마다 따로 세지만 연타는 막는다. */
function hitMemoryLimit(key: string, limit: Limit) {
  const now = Date.now();
  const hits = (memoryHits.get(key) ?? []).filter((t) => now - t < limit.windowMs);
  if (hits.length >= limit.max) {
    memoryHits.set(key, hits);
    return true;
  }
  hits.push(now);
  memoryHits.set(key, hits);
  if (memoryHits.size > 5000) {
    for (const [k, v] of memoryHits) {
      if (v.every((t) => now - t >= RATE_LIMITS.deviceDaily.windowMs)) memoryHits.delete(k);
    }
  }
  return false;
}

async function countSince(
  supabase: SupabaseServer,
  limit: Limit,
  filter?: { column: "device_id" | "ip_hash"; value: string }
) {
  const since = new Date(Date.now() - limit.windowMs).toISOString();
  let query = supabase
    .from("visitor_cards")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if (filter) query = query.eq(filter.column, filter.value);
  const { count, error } = await query;
  if (error) {
    if (filter && isMissingColumnError(error)) rateLimitColumnsMissing = true;
    else console.error("visitor-cards rate count error", error);
    return 0; // 집계 실패로 정상 사용자를 막지 않는다
  }
  return count ?? 0;
}

async function isRateLimited(supabase: SupabaseServer, deviceId: string, ipHash: string) {
  if (hitMemoryLimit(`d:${deviceId}`, RATE_LIMITS.deviceShort)) return true;
  if (hitMemoryLimit(`i:${ipHash}`, RATE_LIMITS.ip)) return true;

  const checks: Promise<boolean>[] = [
    countSince(supabase, RATE_LIMITS.global).then((n) => n >= RATE_LIMITS.global.max),
  ];
  if (!rateLimitColumnsMissing) {
    checks.push(
      countSince(supabase, RATE_LIMITS.deviceShort, { column: "device_id", value: deviceId }).then(
        (n) => n >= RATE_LIMITS.deviceShort.max
      ),
      countSince(supabase, RATE_LIMITS.deviceDaily, { column: "device_id", value: deviceId }).then(
        (n) => n >= RATE_LIMITS.deviceDaily.max
      ),
      countSince(supabase, RATE_LIMITS.ip, { column: "ip_hash", value: ipHash }).then(
        (n) => n >= RATE_LIMITS.ip.max
      )
    );
  }
  return (await Promise.all(checks)).some(Boolean);
}

function withDeviceCookie(response: NextResponse, device: { id: string; isNew: boolean }) {
  if (device.isNew) {
    response.cookies.set(DEVICE_COOKIE, device.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function getSupabaseOrError() {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      supabase: null,
      response: jsonError("Supabase is not configured", 503),
    };
  }
  return { supabase, response: null };
}

export async function POST(request: Request) {
  const device = getDeviceId(request);
  try {
    const { supabase, response } = getSupabaseOrError();
    if (!supabase) return response;

    const body = await request.json();
    const user_text = String(body.user_text ?? "").trim();
    const artwork_id = Number(body.artwork_id);
    const imageDataUrl = String(body.imageDataUrl ?? "");
    const image = parseImageDataUrl(imageDataUrl);

    if (!isValidUserText(user_text)) {
      return jsonError("Invalid user_text", 400);
    }
    if (!Number.isInteger(artwork_id) || artwork_id < 1 || artwork_id > 20) {
      return jsonError("Invalid artwork_id", 400);
    }
    if (!image) {
      return jsonError("Invalid image", 400);
    }

    const ipHash = getIpHash(request);
    if (await isRateLimited(supabase, device.id, ipHash)) {
      const limited = NextResponse.json(
        { error: "rate_limited" },
        { status: 429, headers: { "Retry-After": "600" } }
      );
      return withDeviceCookie(limited, device);
    }

    const storagePath = `${getTodayPath()}/${crypto.randomUUID()}.${image.extension}`;
    const { error: uploadError } = await uploadVisitorCardImage(supabase, storagePath, image);

    if (uploadError) {
      console.error("visitor-cards upload error", uploadError);
      return jsonError("Image upload failed", 500);
    }

    const { data: publicUrlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(storagePath);
    const baseRow = {
      user_text,
      artwork_id,
      storage_path: storagePath,
      storage_url: publicUrlData.publicUrl,
    };
    const insertCard = (row: Record<string, unknown>) =>
      supabase
        .from("visitor_cards")
        .insert(row)
        .select("id,user_text,artwork_id,storage_url,created_at")
        .single<VisitorCardRow>();

    let { data, error: insertError } = rateLimitColumnsMissing
      ? await insertCard(baseRow)
      : await insertCard({ ...baseRow, device_id: device.id, ip_hash: ipHash });
    if (insertError && isMissingColumnError(insertError)) {
      // supabase/visitor_cards.sql 을 아직 실행하지 않은 DB
      rateLimitColumnsMissing = true;
      ({ data, error: insertError } = await insertCard(baseRow));
    }

    if (insertError || !data) {
      console.error("visitor-cards insert error", insertError);
      await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
      return jsonError("Card save failed", 500);
    }

    return withDeviceCookie(NextResponse.json({ ok: true, card: toRecord(data) }), device);
  } catch (error) {
    console.error("visitor-cards POST error", error);
    return jsonError("Internal error", 500);
  }
}

export async function DELETE(request: Request) {
  try {
    if (!isAuthorizedClearRequest(request)) {
      return jsonError("Unauthorized", 401);
    }

    const { supabase, response } = getSupabaseOrError();
    if (!supabase) return response;

    const { data: rows, error: selectError } = await supabase
      .from("visitor_cards")
      .select("id, storage_path, storage_url")
      .returns<Pick<VisitorCardRow, "id" | "storage_path" | "storage_url">[]>();

    if (selectError) {
      console.error("visitor-cards DELETE select error", selectError);
      return jsonError("Card list failed", 500);
    }

    const cards = rows ?? [];
    const storagePaths = cards
      .map(resolveStoragePath)
      .filter((path): path is string => typeof path === "string" && path.length > 0);

    let removedStorageCount = 0;
    if (storagePaths.length > 0) {
      const { error: storageError } = await supabase.storage.from(BUCKET_NAME).remove(storagePaths);
      if (storageError) {
        console.error("visitor-cards DELETE storage error", storageError);
        return jsonError("Storage delete failed", 500);
      }
      removedStorageCount = storagePaths.length;
    }

    if (cards.length > 0) {
      const ids = cards.map((card) => card.id);
      const { error: deleteError } = await supabase.from("visitor_cards").delete().in("id", ids);
      if (deleteError) {
        console.error("visitor-cards DELETE rows error", deleteError);
        return jsonError("Card delete failed", 500);
      }
    }

    const orphanPaths = await listAllStoragePaths(supabase);
    let removedOrphanCount = 0;
    if (orphanPaths.length > 0) {
      const { error: orphanError } = await supabase.storage.from(BUCKET_NAME).remove(orphanPaths);
      if (orphanError) {
        console.error("visitor-cards DELETE orphan storage error", orphanError);
        return jsonError("Orphan storage delete failed", 500);
      }
      removedOrphanCount = orphanPaths.length;
    }

    return NextResponse.json({
      ok: true,
      deleted_rows: cards.length,
      removed_storage_files: removedStorageCount,
      removed_orphan_files: removedOrphanCount,
    });
  } catch (error) {
    console.error("visitor-cards DELETE error", error);
    return jsonError("Internal error", 500);
  }
}

export async function GET() {
  try {
    const { supabase, response } = getSupabaseOrError();
    if (!supabase) return response;

    const { data, error } = await supabase
      .from("visitor_cards")
      .select("id,user_text,artwork_id,storage_url,created_at")
      .order("created_at", { ascending: false })
      .limit(200)
      .returns<VisitorCardRow[]>();

    if (error) {
      console.error("visitor-cards GET error", error);
      return jsonError("Card list failed", 500);
    }

    return NextResponse.json({ cards: (data ?? []).map(toRecord) });
  } catch (error) {
    console.error("visitor-cards GET error", error);
    return jsonError("Internal error", 500);
  }
}
