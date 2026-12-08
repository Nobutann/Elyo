export async function fetchPublicResource(url: string, contentType: string, request: typeof fetch): Promise<Uint8Array> {
  const response = await request(url, {
    headers: { Accept: contentType },
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok || !response.headers.get("content-type")?.includes(contentType)) {
    await response.body?.cancel();
    throw new Error(`Recurso indisponível (${response.status})`);
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Recurso sem conteúdo");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 3_000_000) {
      await reader.cancel();
      throw new Error("Recurso excede o limite de tamanho");
    }
    chunks.push(value);
  }

  const result = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}
