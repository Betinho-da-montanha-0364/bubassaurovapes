import { MedusaContainer } from '@medusajs/framework/types'
import importDraftCatalog from '../scripts/import-catalog'

let running = false
let finished = false

export default async function importCatalogInBackground(container: MedusaContainer) {
  if (process.env.MEDUSA_IMPORT_BACKGROUND !== 'true' || running || finished) return
  running = true
  try {
    finished = await importDraftCatalog({container} as Parameters<typeof importDraftCatalog>[0], 40)
  } finally {
    running = false
  }
}

export const config = {name:'bubassauro-import-draft-catalog',schedule:'*/2 * * * *'}
