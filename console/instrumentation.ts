// Τρέχει μία φορά όταν ξεκινά η κονσόλα: βάζει μπρος την αυτόματη ενημέρωση των φακέλων έργων στο NAS.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') (await import('./lib/project-archive')).startArchiveClock();
}
