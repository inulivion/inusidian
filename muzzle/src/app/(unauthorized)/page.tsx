import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="mx-auto flex h-screen max-w-[760px] flex-col items-center justify-center px-8">
      <h1 className="mb-6 hidden text-center text-[40px] leading-[1.4] font-bold md:block">
        Unleash your learning potential <br /> with{" "}
        <span className="bg-linear-to-b from-[#40c4ff] to-[#2962ff] bg-clip-text text-transparent">
          INUSIDIAN
        </span>
      </h1>

      <h1 className="mb-6 block text-center text-[28px] font-bold md:hidden">
        Unleash your <br /> learning potential with <br />
        <span className="bg-linear-to-b from-[#40c4ff] to-[#2962ff] bg-clip-text text-transparent">
          INUSIDIAN
        </span>
      </h1>

      <p className="mb-8 text-center text-sm md:text-lg md:leading-[1.8]">
        INUSIDIANは擬似的な間隔反復システム（SRS）を採用した単語カードアプリです。
        <br />
        忘却曲線の原理を活用して効率的に語彙を学習できるよう支援します。
      </p>

      <div className="flex gap-4">
        <Button
          className="w-40"
          variant="contained"
          component={Link}
          href="/auth/login?screen_hint=signup"
          buttonDesign="secondary"
        >
          新規登録
        </Button>
        <Button
          className="w-40"
          variant="outlined"
          component={Link}
          href="/auth/login"
          buttonDesign="secondary"
        >
          ログイン
        </Button>
      </div>
    </div>
  );
}
