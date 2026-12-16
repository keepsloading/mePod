import { getCloudflareContext } from "@opennextjs/cloudflare";

export const APP_URL = "";
export const API_URL = `${APP_URL}/api`;

export const getRootAppUrl = () => {
  const isDev = process.env.NODE_ENV === "development";
  const protocol = isDev ? "http" : "https";
  const rootUrl = isDev
    ? "127.0.0.1:3000"
    : process.env.SITE_URL || "play.mepod.workers.dev";
  return `${protocol}://${rootUrl}`;
};

export const DEFAULT_ARTWORK_URL = `${APP_URL}/default_album_artwork.png`;

/**
 * Reads a secret from Cloudflare env bindings.
 * Works with Worker secrets in production and .dev.vars during local development.
 */
async function getSecret(
  name: string,
  options?: { optional: true }
): Promise<string>;
async function getSecret(
  name: string,
  options: { optional: true }
): Promise<string | undefined>;
async function getSecret(
  name: string,
  options?: { optional?: boolean }
): Promise<string | undefined> {
  const { env } = await getCloudflareContext({ async: true });
  const binding = (env as Record<string, unknown>)[name];

  if (typeof binding === "string") return binding;

  if (binding && typeof (binding as any).get === "function") {
    try {
      return await (binding as { get(): Promise<string> }).get();
    } catch {
      if (options?.optional) return undefined;
      throw new Error(`Secret "${name}" is not configured for this Worker.`);
    }
  }

  if (options?.optional) return undefined;
  throw new Error(`Secret "${name}" is not configured for this Worker.`);
}

export function getAppleDeveloperToken() {
  return getSecret("APPLE_DEVELOPER_TOKEN", { optional: true });
}

export async function getYoutubeOAuthClientId() {
  return (
    process.env.YOUTUBE_OAUTH_CLIENT_ID ??
    (await getSecret("YOUTUBE_OAUTH_CLIENT_ID", { optional: true }))
  );
}

export async function getYoutubeOAuthClientSecret() {
  return (
    process.env.YOUTUBE_OAUTH_CLIENT_SECRET ??
    (await getSecret("YOUTUBE_OAUTH_CLIENT_SECRET", { optional: true }))
  );
}
