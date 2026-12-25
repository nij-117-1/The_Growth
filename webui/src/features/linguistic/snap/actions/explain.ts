/** Server Action for Snap and Learn. The photo is checked, sent to the model, and never stored. */
"use server";

import { UserFacingError } from "@/lib/action-result";
import { checkImageBytes } from "@/features/practice/visual-feedback/lib/image-check";
import { recordPractice } from "@/features/linguistic/memory/store";
import { engineAction, getEnginePair, runEngine } from "@/features/linguistic/shared/run";
import { cleanSnap, SNAP_INSTRUCTIONS, SnapSchema } from "../lib/snap";

export async function explainPhotoAction(form: FormData) {
  return engineAction("snap", async () => {
    const file = form.get("photo");
    if (!(file instanceof File)) throw new UserFacingError("Choose a photo first.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = checkImageBytes(file.type, bytes);
    if ("error" in check) throw new UserFacingError(check.error);

    const pair = await getEnginePair();
    const data = cleanSnap(
      await runEngine(pair, {
        instructions: SNAP_INSTRUCTIONS,
        sections: [{ label: "Task", value: "Explain the attached photo." }],
        images: [{ mimeType: check.type, base64: Buffer.from(bytes).toString("base64") }],
        schema: SnapSchema,
        toolName: "explain_photo",
        toolDescription: "Explain the text and objects in the photo.",
        temperature: 0.2,
      }),
    );
    // Memory is a bonus: a failed write must not lose the answer.
    await recordPractice({ activity: "snap", topic: data.kind.slice(0, 200) }).catch((error) => console.error("[linguistic:snap]", error));
    return { ...data, targetLanguage: pair.targetLanguage };
  });
}
