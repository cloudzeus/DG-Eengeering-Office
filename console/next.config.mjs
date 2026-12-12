/** @type {import('next').NextConfig} */
const nextConfig = {
  // Console reads files from the parent office repo at runtime (server only).
  outputFileTracingRoot: new URL('..', import.meta.url).pathname,
  // transformers.js uses onnxruntime-node native bindings — keep it external (never bundle).
  serverExternalPackages: ['@huggingface/transformers'],
};
export default nextConfig;
