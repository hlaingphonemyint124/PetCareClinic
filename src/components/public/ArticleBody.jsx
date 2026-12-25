// The first photo leads the article; the rest sit between paragraphs, never cropped
export default function ArticleBody({ paras, photos }) {
  const [lead, ...rest] = photos
  const picture = p => <img key={p.url} src={p.url} alt="" loading="lazy" className="block w-full h-auto rounded-2xl mb-6" />
  const slots = Array.from({ length: Math.max(paras.length, 1) }, () => [])
  rest.forEach((p, i) => slots[Math.floor((i + 1) * slots.length / (rest.length + 1))].push(p))
  return (
    <article>
      {lead && picture(lead)}
      {slots.map((images, i) => (
        <div key={i}>
          {images.map(picture)}
          {paras[i] && <p className="text-base md:text-lg leading-relaxed mb-6">{paras[i]}</p>}
        </div>
      ))}
    </article>
  )
}
