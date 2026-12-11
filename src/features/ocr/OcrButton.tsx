import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getAiStatus, readImage, type AiStatus } from "./client";
import { pickLiters } from "./logic";
import { useS } from "./strings";

type Props = {
  /** URL of the scanned image (the upload's in-memory preview). Without it the button is hidden. */
  imageUrl: string | undefined;
  /** Called with the number the model read; the person still has to check and save it. */
  onRead: (value: number) => void;
};

type Phase = "idle" | "confirm" | "busy" | "failed" | "nothing";

/** "Read it from the image": hidden without a model; asks permission before the image leaves. */
export function OcrButton({ imageUrl, onRead }: Props) {
  const s = useS();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => {
    let live = true;
    void getAiStatus().then((v) => live && setStatus(v));
    return () => {
      live = false;
    };
  }, []);

  if (!status?.ai || !imageUrl) return null;

  const name = status.local
    ? s("providerLocal")
    : status.provider === "anthropic"
      ? s("providerAnthropic")
      : s("providerOpenai");

  const run = async () => {
    setPhase("busy");
    const items = await readImage(imageUrl);
    if (!items) return setPhase("failed");
    const liters = pickLiters(items);
    if (liters === null) return setPhase("nothing");
    setPhase("idle");
    onRead(liters);
  };

  return (
    <div className="mt-3">
      {phase === "idle" && (
        <Button type="button" variant="outline" onClick={() => setPhase("confirm")}>
          {s("read")}
        </Button>
      )}
      {phase === "confirm" && (
        <div role="group" className="space-y-2">
          <p className="text-sm">
            {s(status.local ? "confirmLocal" : "confirmCloud", { provider: name })}
          </p>
          <div className="flex gap-2">
            <Button type="button" onClick={() => void run()}>
              {s("go")}
            </Button>
            <Button type="button" variant="outline" onClick={() => setPhase("idle")}>
              {s("cancel")}
            </Button>
          </div>
        </div>
      )}
      {phase === "busy" && (
        <p role="status" className="text-sm text-muted-foreground">
          {s("reading")}
        </p>
      )}
      {(phase === "failed" || phase === "nothing") && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {s(phase === "failed" ? "failed" : "nothing")}
          </p>
          <Button type="button" variant="outline" onClick={() => setPhase("idle")}>
            {s("cancel")}
          </Button>
        </div>
      )}
    </div>
  );
}
