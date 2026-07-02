import { createClient } from "@supabase/supabase-js";

// anon 키는 클라이언트에 노출되어도 되는 공개 키지만(접근은 RLS 정책으로 보호됨),
// 값 관리를 위해 .env 파일에서 읽는다. Vite는 VITE_ 접두사 변수만 클라이언트에 노출한다.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    "Supabase 환경변수가 없습니다. .env 파일에 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 를 설정하세요."
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 인증이 없는 게임이라 사과 개수는 단일 행(id=1)에 전역으로 저장한다.
const ITEM_ID = 1;

// 저장된 사과 개수를 불러온다. 실패 시 null 반환.
export async function loadApples() {
  const { data, error } = await supabase
    .from("item")
    .select("apple")
    .eq("id", ITEM_ID)
    .maybeSingle();

  if (error) {
    console.error("사과 불러오기 실패:", error.message);
    return null;
  }
  return data?.apple ?? 0;
}

// 사과 개수를 저장한다(행이 없으면 생성).
export async function saveApples(count) {
  const { error } = await supabase
    .from("item")
    .upsert({ id: ITEM_ID, apple: count });

  if (error) console.error("사과 저장 실패:", error.message);
}
