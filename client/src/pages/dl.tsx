import BillListPage from "@/components/bill-list-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

const statusLegend = [
  {
    label: "Da assegnare",
    description: "Il decreto non e' ancora stato assegnato alla commissione competente.",
  },
  {
    label: "Assegnato / assegnato (no esame)",
    description: "Assegnato alla commissione; l'esame non e' ancora iniziato.",
  },
  {
    label: "Esame in commissione",
    description: "La commissione sta esaminando il testo e puo' proporre modifiche.",
  },
  {
    label: "In discussione",
    description: "Il decreto e' in discussione in Aula.",
  },
  {
    label: "Approvato con modificazioni",
    description: "Approvato con modifiche; trasmesso all'altro ramo per la conversione.",
  },
  {
    label: "Approvato definitivamente (legge)",
    description: "Conversione completata; e' legge.",
  },
  {
    label: "Restituito al Governo",
    description: "Rinviato al Governo per essere ripresentato.",
  },
];

export default function DLPage() {
  return (
    <BillListPage
      type="DL"
      title="Decreti Legge (DL)"
      description="Provvedimenti gia' in vigore: il Parlamento decide se confermarli o farli decadere."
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
            Il Decreto-Legge e' gia' in vigore: nasce per urgenza e il Parlamento deve decidere
            se confermarlo o farlo decadere. Il tuo voto qui e' un <strong>giudizio politico</strong>
            sull'urgenza e sul metodo scelto.
          </p>
          <p>
            Approfondimento ufficiale: {" "}
            <a
              href="https://www.camera.it/leg19/577"
              target="_blank"
              rel="noreferrer"
              className="text-institutional-600 hover:text-institutional-700 underline"
            >
              Camera dei deputati - Ultimi decreti legge esaminati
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
