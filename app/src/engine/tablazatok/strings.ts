import { defineStrings } from "../i18n";
import { texts } from "./texts";

/** For components: `const s = useS(); s("q.P01")`. */
export const useS = defineStrings(texts);
