/** .env dosyasını (varsa) process.env'e yükler. Node 20.12+ yerleşik loadEnvFile kullanır, ekstra paket gerekmez. */
export function loadEnv(): void {
  try {
    process.loadEnvFile();
  } catch {
    // .env yoksa sessiz geç — gerçek ortam değişkenleri (CI vb.) zaten set edilmiş olabilir.
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} tanımlı değil. .env.example'a bakıp proje kökünde bir .env dosyası oluştur.`);
  }
  return value;
}
