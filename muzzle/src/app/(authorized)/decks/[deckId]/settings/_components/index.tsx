"use client";

import { deleteDeck, exportDeck, updateDeck } from "@/features/deck/actions";
import type { DeckDetail } from "@/features/deck/types";
import { ChangeEvent, FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type Props = {
  deck: DeckDetail;
};

export default function DeckSettingsPage({ deck }: Props) {
  const [formData, setFormData] = useState({
    deckName: deck.deckName,
    deckDescription: deck.deckDescription,
    cardFields: deck.cardFields.map((field) => ({
      fieldId: field.id,
      fieldName: field.fieldName,
      fieldType: field.fieldType,
    })),
  });

  // 通常のフィールドの変更処理
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // cardFieldsの特定のインデックスの値変更処理
  const handleFieldChange = (index: number, value: string) => {
    const newFields = [...formData.cardFields]; // 現在の値をコピー
    newFields[index] = { ...newFields[index], fieldName: value }; // 該当フィールドのみ更新
    setFormData((prev) => ({
      ...prev,
      cardFields: newFields,
    }));
  };

  const handleSubmit = async (e: FormEvent<Element>) => {
    e.preventDefault();

    const result = await updateDeck(deck.id, {
      deckName: formData.deckName,
      deckDescription: formData.deckDescription,
      cardFields: formData.cardFields.map(({ fieldId, fieldName }) => ({
        fieldId,
        fieldName,
      })),
    });
    if (result.ok) {
      toast.success("デッキを更新しました");
    } else {
      toast.error(result.message);
    }
  };

  // デッキをエクスポート
  const handleExport = async () => {
    const result = await exportDeck(deck.id);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    // JSONファイルとしてダウンロード
    const blob = new Blob([JSON.stringify(result.data, null, 2)], {
      type: "application/json",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${deck.deckName}-${
      new Date().toISOString().split("T")[0]
    }.json`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const router = useRouter();
  // デッキを削除
  const handleDelete = async () => {
    if (confirm("デッキを削除しますか？")) {
      const result = await deleteDeck(deck.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      router.push("/home");
    }
  };

  return (
    <>
      <div className="mb-2 flex flex-col justify-between md:flex-row">
        <h3 className="mb-2 text-xl font-semibold md:mb-0">デッキ基本情報</h3>
        <Button buttonDesign="secondary" onClick={handleExport}>
          デッキをエクスポート
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="deckName">デッキ名</Label>
          <Input
            id="deckName"
            type="text"
            name="deckName"
            value={formData.deckName}
            onChange={handleChange}
            required
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="deckDescription">デッキ説明文</Label>
          <Input
            id="deckDescription"
            type="text"
            name="deckDescription"
            value={formData.deckDescription}
            onChange={handleChange}
            required
            className="w-full"
          />
        </div>

        <h3 className="mt-4 mb-2 text-xl font-semibold">
          カードのフィールドを設定
        </h3>

        {formData.cardFields.map((field, index) => (
          <div key={index} className="flex max-w-[300px] flex-col gap-1">
            <Label htmlFor={`field-${index}`}>
              {field.fieldType === "primary" || field.fieldType === "front"
                ? "表"
                : "裏"}
            </Label>
            <Input
              id={`field-${index}`}
              type="text"
              value={field.fieldName}
              onChange={(e) => handleFieldChange(index, e.target.value)}
              required
            />
          </div>
        ))}

        <Button
          buttonDesign="secondary"
          type="submit"
          className="mt-2 max-w-[300px]"
        >
          更新
        </Button>
        <Button
          buttonDesign="secondary"
          className="max-w-[300px]"
          onClick={handleDelete}
          type="button"
        >
          デッキを削除
        </Button>
      </form>
    </>
  );
}
