/**
 * Closes the emulator after the last test. On Windows, Oracle's `java` launcher
 * starts a second process that firebase-tools does not stop, which would keep the
 * port busy and break the next run.
 */
export function teardown() {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  if (!host || process.platform !== "win32") return;
  return fetch(`http://${host}/shutdown`, { method: "POST" }).then(
    () => undefined,
    () => undefined,
  );
}
