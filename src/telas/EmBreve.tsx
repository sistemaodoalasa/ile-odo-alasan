import { Card, Titulo } from '../componentes/ui'

export default function EmBreve({ titulo, fase }: { titulo: string; fase: number }) {
  return (
    <>
      <Titulo>{titulo}</Titulo>
      <Card className="py-6 text-center text-suave">Esta parte chega na fase {fase}.</Card>
    </>
  )
}
