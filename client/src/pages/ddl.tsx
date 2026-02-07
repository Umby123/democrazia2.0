import BillListPage from "@/components/bill-list-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const statusLegend = [
  {
    label: "Da assegnare / Da assegnare a commissione",
    description: "Il disegno di legge non e' ancora stato assegnato alla commissione competente.",
  },
  {
    label: "Assegnato",
    description: "E' stato assegnato alla commissione, ma l'esame non e' ancora iniziato.",
  },
  {
    label: "Esame in commissione",
    description: "La commissione sta esaminando il testo e puo' proporre modifiche.",
  },
  {
    label: "Concluso l'esame / In relazione",
    description: "L'esame in commissione e' terminato e si attende la relazione per l'Aula.",
  },
  {
    label: "In discussione / all'esame assemblea",
    description: "Il DDL e' in discussione in Aula.",
  },
  {
    label: "Rinviato in commissione",
    description: "L'Aula ha rinviato il testo alla commissione per ulteriori approfondimenti.",
  },
  {
    label: "Approvato (trasmesso all'altro ramo)",
    description: "E' stato approvato da un ramo ed e' stato trasmesso all'altro.",
  },
  {
    label: "Approvato con modificazioni / testo unificato",
    description: "Approvato con modifiche o in un testo unificato, poi trasmesso all'altro ramo.",
  },
  {
    label: "Approvato definitivamente (legge)",
    description: "Iter concluso con approvazione definitiva; puo' essere in attesa di pubblicazione.",
  },
  {
    label: "Respinto",
    description: "Il DDL non e' stato approvato.",
  },
  {
    label: "Ritirato",
    description: "Il proponente ha ritirato il disegno di legge.",
  },
  {
    label: "Assorbito",
    description: "Il contenuto e' confluito in un altro provvedimento.",
  },
  {
    label: "Stralcio",
    description: "Il testo e' stato separato o si e' concluso con stralcio.",
  },
  {
    label: "Cancellato dall'OdG",
    description: "Rimosso dal calendario dei lavori.",
  },
  {
    label: "Restituito al Governo",
    description: "Rinviato al Governo per ripresentazione all'altro ramo.",
  },
  {
    label: "Quorum firme non raggiunto",
    description: "Non ha raggiunto le firme previste per essere esaminato.",
  },
];

export default function DDLPage() {
  return (
    <BillListPage
      type="DDL"
      title="Disegni di Legge (DDL)"
      description="Proposte in discussione che possono essere modificate, emendate o decadere durante l'iter parlamentare."
      headerTop={
        <Link href="/" className="inline-flex">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Torna alla Home
          </Button>
        </Link>
      }
      extraContent={
        <div className="space-y-4 text-sm text-slate-600">
          <p>
            Il Disegno di Legge e' una proposta in evoluzione: il testo puo' cambiare piu' volte prima
            di diventare legge. Il tuo voto qui e' un <strong>orientamento civico</strong> sul testo attuale,
            utile a capire il consenso informato.
          </p>
          <p>
            Approfondimento ufficiale: {" "}
            <a
              href="https://www.camera.it/leg19/141"
              target="_blank"
              rel="noreferrer"
              className="text-institutional-600 hover:text-institutional-700 underline"
            >
              Camera dei deputati - Progetti di legge
            </a>
          </p>

          <Card className="border-slate-200">
            <CardContent className="p-4">
              <details className="group">
                <summary className="cursor-pointer text-sm font-medium text-slate-800">
                  Clicca qui per vedere il significato degli stati della proposta
                </summary>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  {statusLegend.map((item) => (
                    <div key={item.label}>
                      <span className="font-medium text-slate-800">{item.label}:</span> {item.description}
                    </div>
                  ))}
                </div>
              </details>
            </CardContent>
          </Card>
        </div>
      }
    />
  );
}
