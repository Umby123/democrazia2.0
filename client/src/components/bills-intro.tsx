import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Compass, Gavel } from "lucide-react";
import { Link } from "wouter";

export default function BillsIntro() {
  return (
    <section className="mb-10">
      <Card className="mb-6 border-institutional-200">
        <CardContent className="p-6 text-center space-y-3">
          <h2 className="text-xl font-bold text-slate-900">
            Esprimi la tua opinione informata su DL e DDL
          </h2>
          <p className="text-sm text-slate-600">
            Percorri il flusso informativo (chat e quiz) e poi vota: decreti legge o disegni di legge.
          </p>
          <div className="flex justify-center gap-2">
            <Link href="/dl">
              <Button variant="outline">Vai ai DL</Button>
            </Link>
            <Link href="/ddl">
              <Button variant="outline">Vai ai DDL</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200">
          <CardContent className="p-8 text-center space-y-5">
            <div className="flex items-center justify-center gap-2">
              <Compass className="h-5 w-5 text-institutional-600" />
              <h3 className="text-lg font-semibold text-slate-900">DDL - Disegno di Legge</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong>Proposta in discussione</strong> che puo' cambiare o decadere.
              Il tuo voto e' un <strong>orientamento civico</strong>.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              "Se questo testo diventasse legge cosi' com'e' oggi, saresti favorevole?"
            </p>
            <div className="flex justify-center">
              <Link href="/ddl">
                <Button className="bg-institutional-500 hover:bg-institutional-600">Vai ai DDL</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-8 text-center space-y-5">
            <div className="flex items-center justify-center gap-2">
              <Gavel className="h-5 w-5 text-rejection-600" />
              <h3 className="text-lg font-semibold text-slate-900">DL - Decreto Legge</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong>Atto gia' in vigore</strong>: il Parlamento decide se confermarlo o farlo decadere.
              Il tuo voto esprime un <strong>giudizio politico</strong> su urgenza e metodo.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              "Approvi o respingi l'uso del decreto-legge su questo tema?"
            </p>
            <div className="flex justify-center">
              <Link href="/dl">
                <Button className="bg-rejection-500 hover:bg-rejection-600 text-white">Vai ai DL</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
