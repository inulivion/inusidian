import { FormInput } from "@/components/ui/form-input";
import { Plus, X } from "lucide-react";

interface FieldArraySectionProps {
  fields: Array<{ fieldName: string; fieldType: string }>;
  labelPrefix: string;
  placeholder: string;
  onFieldChange: (index: number, value: string) => void;
  onAddField: () => void;
  onRemoveField: (index: number) => void;
}

export function FieldArraySection({
  fields,
  labelPrefix,
  placeholder,
  onFieldChange,
  onAddField,
  onRemoveField,
}: FieldArraySectionProps) {
  return (
    <div className="flex-1">
      {fields.map((field, index) => (
        <div key={index} className="mb-2 flex items-end gap-2">
          <FormInput
            label={`${labelPrefix}${index + 1}*`}
            type="text"
            name={`${labelPrefix.toLowerCase()}_${index}`}
            value={field.fieldName}
            onChange={(e) => onFieldChange(index, e.target.value)}
            required
            placeholder={placeholder}
            className="w-[225px]"
          />
          {index === 0 ? (
            <button
              type="button"
              onClick={onAddField}
              className="hover:text-foreground mb-2 cursor-pointer p-2 text-[#9E9E9E] transition-colors"
              aria-label="フィールドを追加"
            >
              <Plus className="h-6 w-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRemoveField(index)}
              className="hover:text-foreground mb-2 cursor-pointer p-2 text-[#9E9E9E] transition-colors"
              aria-label="フィールドを削除"
            >
              <X className="h-6 w-6" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
