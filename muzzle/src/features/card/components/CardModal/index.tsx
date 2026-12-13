import { deleteCard, updateCard } from "@/features/card/actions";
import type { Card, CardValuesInput } from "@/features/card/types";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function CardModal({
  open,
  handleClose,
  card,
}: {
  open: boolean;
  handleClose: () => void;
  card: Card;
}) {
  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-[80%] p-6 md:w-[800px]">
        <DialogHeader>
          <DialogTitle>カード編集</DialogTitle>
        </DialogHeader>
        {/* DialogContent は閉じるとアンマウントされるので、開くたびにカードの値でフォームを初期化する */}
        <CardEditForm card={card} handleClose={handleClose} />
      </DialogContent>
    </Dialog>
  );
}

function CardEditForm({
  card,
  handleClose,
}: {
  card: Card;
  handleClose: () => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<CardValuesInput>(() =>
    card.cardValues.map((value) => ({
      cardFieldId: value.field.id,
      content: value.content,
    })),
  );

  const handleFieldChange = (index: number, content: string) => {
    setValues((prev) =>
      prev.map((value, i) => (i === index ? { ...value, content } : value)),
    );
  };

  // カード編集
  const handleSubmit = async (e: FormEvent<Element>) => {
    e.preventDefault();

    const result = await updateCard(card.deckId, card.id, values);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    handleClose();
    router.refresh();
  };

  // カード削除
  const handleDelete = async () => {
    const confirm = window.confirm("本当に削除しますか？");
    if (!confirm) return;
    const result = await deleteCard(card.deckId, card.id);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    handleClose();
    router.push(`/decks/${card.deckId}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {card.cardValues.map((value, idx) => (
        <div key={value.field.id} className="flex flex-col gap-1">
          <Label htmlFor={`field-${value.field.id}`}>
            {value.field.fieldName}
          </Label>
          <Input
            id={`field-${value.field.id}`}
            type="text"
            value={values[idx]?.content ?? ""}
            onChange={(e) => handleFieldChange(idx, e.target.value)}
            className="w-full"
          />
        </div>
      ))}

      <div className="flex justify-between">
        <Button buttonDesign="secondary" onClick={handleDelete} type="button">
          削除
        </Button>
        <div className="flex gap-1">
          <Button
            buttonDesign="secondary"
            variant="outlined"
            onClick={handleClose}
            type="button"
          >
            戻る
          </Button>
          <Button buttonDesign="secondary" type="submit">
            保存
          </Button>
        </div>
      </div>
    </form>
  );
}
