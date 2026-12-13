"use client";

import { createCard } from "@/features/card/actions";
import type { DeckDetail } from "@/features/deck/types";
import type { CardValuesInput } from "@/features/card/types";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type Props = {
  deck: DeckDetail;
};

export default function CreateCardPage({ deck }: Props) {
  // 各カード属性ごとにcardFieldIdとcontentを持つ
  const emptyValues = (): CardValuesInput =>
    deck.cardFields.map((field) => ({ cardFieldId: field.id, content: "" }));
  const [values, setValues] = useState<CardValuesInput>(emptyValues);

  const handleFieldChange = (index: number, content: string) => {
    setValues((prev) =>
      prev.map((value, i) => (i === index ? { ...value, content } : value)),
    );
  };

  const handleSubmit = async (e: FormEvent<Element>) => {
    e.preventDefault();

    const result = await createCard(deck.id, values);
    if (result.ok) {
      setValues(emptyValues()); // フォームをリセット
      toast.success("カードを作成しました");
    } else {
      toast.error(result.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      {deck.cardFields.map((field, idx) => (
        <div key={field.id} className="flex flex-col gap-1">
          <Label htmlFor={`field-${field.id}`}>{field.fieldName}</Label>
          <Input
            id={`field-${field.id}`}
            type="text"
            value={values[idx]?.content ?? ""}
            onChange={(e) => handleFieldChange(idx, e.target.value)}
            className="w-full"
          />
        </div>
      ))}

      <div>
        <Button buttonDesign="secondary" type="submit">
          カードを作成
        </Button>
      </div>
    </form>
  );
}
