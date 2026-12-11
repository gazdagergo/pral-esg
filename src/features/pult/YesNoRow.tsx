import { Button } from "@/components/ui/button";
import { useS } from "./strings";

type Props = {
  text: string;
  hint?: string | undefined;
  value: boolean | undefined;
  onChange: (v: boolean) => void;
};

/** One compact line: the question and an Yes/No switch. The chosen side stays marked. */
export function YesNoRow({ text, hint, value, onChange }: Props) {
  const s = useS();
  const btn = (v: boolean, label: string) => (
    <Button
      type="button"
      size="sm"
      variant={value === v ? "secondary" : "outline"}
      aria-pressed={value === v}
      className={`min-w-16 ${value === v ? "border border-foreground font-semibold" : ""}`}
      onClick={() => onChange(v)}
    >
      {label}
    </Button>
  );
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border py-2">
      <div className="min-w-0 flex-1 basis-64">
        <p>{text}</p>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex gap-2">
        {btn(true, s("yes"))}
        {btn(false, s("no"))}
      </div>
    </li>
  );
}
