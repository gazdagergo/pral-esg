import { defineStrings } from "@/i18n";

export const useS = defineStrings({
  hu: {
    read: "Kiolvastatom a képről",
    confirmCloud: "Ez a kép a(z) {provider} modellhez kerül. Mehet?",
    confirmLocal: "Ez a kép a(z) {provider} modellnek megy, de a gépén marad. Mehet?",
    go: "Mehet",
    cancel: "Mégsem",
    reading: "Olvasom a képet…",
    failed: "Nem sikerült kiolvasni. Kérem, írja be kézzel.",
    nothing: "Nem találtam gázolajsort a képen. Kérem, írja be kézzel.",
    marked: "MI olvasta – ellenőrizze",
    markedHelp: "Nézze meg a képen, és ha stimmel, mentse el.",
    providerAnthropic: "Claude (Anthropic, felhő)",
    providerOpenai: "külső (OpenAI-kompatibilis)",
    providerLocal: "helyi",
  },
  en: {
    read: "Read it from the image",
    confirmCloud: "This image will be sent to the {provider} model. Go ahead?",
    confirmLocal: "This image goes to the {provider} model, but stays on your computer. Go ahead?",
    go: "Go ahead",
    cancel: "Cancel",
    reading: "Reading the image…",
    failed: "Could not read it. Please type it in.",
    nothing: "No diesel line found in the image. Please type it in.",
    marked: "Read by AI – please check",
    markedHelp: "Compare with the image and save if it is right.",
    providerAnthropic: "Claude (Anthropic, cloud)",
    providerOpenai: "external (OpenAI-compatible)",
    providerLocal: "local",
  },
});
