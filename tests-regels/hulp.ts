import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, type Firestore, setDoc } from 'firebase/firestore'

/** Alleen voor de tests, dit is geen echte familiecode. */
export const CODE = 'testcodetestcodetestcodetestcode'
export const PROJECT = 'demo-ameland'

export const omgeving = (): Promise<RulesTestEnvironment> =>
  initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 },
  })
export async function schoon(t: RulesTestEnvironment) {
  // De emulator geeft soms een fout als een vorige verbinding net wordt gesloten.
  for (let i = 0; ; i++)
    try {
      await t.clearFirestore()
      break
    } catch (e) {
      if (i === 5) throw e
      await new Promise((k) => setTimeout(k, 200))
    }
  await t.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore() as unknown as Firestore, 'families', CODE), { naam: 'Test' }))
}
