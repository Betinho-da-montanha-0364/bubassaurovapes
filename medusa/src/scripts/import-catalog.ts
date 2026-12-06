import { ExecArgs } from '@medusajs/framework/types'
import { Modules, ProductStatus } from '@medusajs/framework/utils'
import { createProductsWorkflow } from '@medusajs/medusa/core-flows'
import { readFile } from 'node:fs/promises'

const storefront = 'https://bubassaurovapes-pedidos.da6021217.workers.dev/'
const chunkSize = 20

type SourceVariant = {
  id: string | number
  name: string
  price?: number | null
  stock?: boolean | null
  photo?: string
}

type SourceProduct = SourceVariant & {
  photos?: string[]
  variants?: SourceVariant[]
  category: string
  brand?: string
  store?: string
  source?: string
}

export default async function importDraftCatalog({ container }: ExecArgs, limit = Infinity) {
  const logger = container.resolve('logger')
  const products = container.resolve(Modules.PRODUCT)
  let catalogText: string
  if (process.env.MEDUSA_CATALOG_FILE) {
    catalogText = await readFile(process.env.MEDUSA_CATALOG_FILE,'utf8')
  } else {
    const response = await fetch(new URL('catalogo.js',storefront),{
      redirect:'error', signal:AbortSignal.timeout(12000)
    })
    if (!response.ok) throw new Error('Catálogo indisponível para importação.')
    catalogText = await response.text()
  }
  const catalog: SourceProduct[] = JSON.parse(catalogText.trim().replace(/^const items = /,'').replace(/;$/,''))
  const drafts = catalog.flatMap(item => {
    const images = [...new Set([item.photo, ...(item.photos ?? [])].filter((url): url is string => Boolean(url)))]
      .map(url => ({ url:new URL(url,storefront).href }))
    if (!images.length) return []
    const options = new Set<string>()
    const variants = (item.variants?.length ? item.variants : [item]).map(variant => {
      const simple = variant === item
      let title = simple ? 'Padrão' : (variant.name || 'Variante')
      if (options.has(title)) title += ' ('+variant.id+')'
      options.add(title)
      const price = variant.price
      return {
        title,
        sku:'BUBA-'+item.id+(simple ? '' : '-'+variant.id),
        manage_inventory:true,
        allow_backorder:false,
        options:{Modelo:title},
        prices:typeof price === 'number' && Number.isFinite(price) && price >= 0.01
          ? [{currency_code:'brl',amount:price}] : [],
        metadata:{reference_stock:variant.stock ?? null}
      }
    })
    return [{
      handle:'bubassauro-'+item.id,
      external_id:String(item.id),
      title:item.name,
      subtitle:item.category,
      status:ProductStatus.DRAFT,
      images,
      thumbnail:images[0].url,
      options:[{title:'Modelo',values:[...options]}],
      variants,
      metadata:{source_store:item.store ?? null,source_url:item.source ?? null,brand:item.brand ?? null}
    }]
  })
  let imported = 0
  for (let i = 0; i < drafts.length; i += chunkSize) {
    const batch = drafts.slice(i,i+chunkSize)
    const existing = await products.listProducts({handle:batch.map(item=>item.handle)}, {take:chunkSize,select:['handle']})
    const handles = new Set(existing.map(item=>item.handle))
    const pending = batch.filter(item=>!handles.has(item.handle)).slice(0,limit-imported)
    if (!pending.length) continue
    await createProductsWorkflow(container).run({input:{products:pending}})
    imported += pending.length
    logger.info('Rascunhos criados nesta execução: '+imported+' de até '+drafts.length+'.')
    if (imported >= limit) return false
  }
  logger.info('Catálogo Medusa: '+imported+' rascunhos criados de '+drafts.length+' registros.')
  return true
}
