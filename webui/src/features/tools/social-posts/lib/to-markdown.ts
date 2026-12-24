/** Copy / Download text for a set of posts. Pure. */
import type { SocialPostResponse } from "../types";

export function postsToMarkdown(result: SocialPostResponse): string {
  const heading = result.platform ? `# ${result.platform} post drafts` : "# Social post drafts";
  const posts = result.post_suggestions.map(
    (post, index) =>
      `## Post ${index + 1}\n\n${post.content.trim()}\n\n_Why it works: ${post.designer_notes.trim()}_`,
  );
  return [heading, result.user_message.trim(), ...posts].filter(Boolean).join("\n\n") + "\n";
}
