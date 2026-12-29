import { supabase } from './supabase'
import { prepareImage } from './prepareImage'

export async function uploadPhoto(original, folder = '') {
  const file = await prepareImage(original)
  const path = `${folder}${crypto.randomUUID()}.${file.name.split('.').pop()}`
  const { error } = await supabase.storage.from('blog-covers').upload(path, file, { contentType: file.type })
  if (error) throw error
  return supabase.storage.from('blog-covers').getPublicUrl(path).data.publicUrl
}
