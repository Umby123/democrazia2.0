import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Vote, Users, Shield, TrendingUp } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-institutional-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-institutional-500 rounded-lg flex items-center justify-center">
                <Vote className="text-white h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Democrazia 2.0</h1>
                <p className="text-sm text-slate-500">Partecipazione Legislativa Digitale</p>
              </div>
            </div>
            <Button onClick={() => window.location.href = "/api/auth/github"} className="bg-institutional-500 hover:bg-institutional-600">
              Accedi con GitHub
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
            La tua voce conta
            <span className="block text-institutional-500">nelle decisioni legislative</span>
          </h1>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto mb-8">
            Partecipa attivamente ai processi legislativi italiani attraverso un percorso informativo 
            guidato e vota in modo consapevole e sicuro.
          </p>
          <Button 
            onClick={() => window.location.href = "/api/auth/github"} 
            size="lg" 
            className="bg-institutional-500 hover:bg-institutional-600 text-lg px-8 py-4"
          >
            Inizia a Partecipare
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-12">
            Come Funziona Democrazia 2.0
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center">
              <CardHeader>
                <div className="w-12 h-12 bg-institutional-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="text-institutional-500 h-6 w-6" />
                </div>
                <CardTitle className="text-lg">Autenticazione Sicura</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Accedi con OAuth GitHub per garantire identità verificata e voto unico
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="w-12 h-12 bg-approval-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Users className="text-approval-500 h-6 w-6" />
                </div>
                <CardTitle className="text-lg">Percorso Informativo</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Leggi, guarda video, dialoga con AI e supera un quiz prima di votare
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Vote className="text-yellow-600 h-6 w-6" />
                </div>
                <CardTitle className="text-lg">Voto Consapevole</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Esprimi la tua preferenza solo dopo aver completato la formazione
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="text-blue-500 h-6 w-6" />
                </div>
                <CardTitle className="text-lg">Consenso Popolare</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Visualizza in tempo reale l'andamento dell'opinione pubblica
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-institutional-500 mb-2">100%</div>
              <div className="text-slate-600">Voti Verificati</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-approval-500 mb-2">84%</div>
              <div className="text-slate-600">Tasso di Completamento</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-blue-500 mb-2">24/7</div>
              <div className="text-slate-600">Accesso Garantito</div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-4 mb-4">
              <div className="w-8 h-8 bg-institutional-500 rounded-lg flex items-center justify-center">
                <Vote className="text-white h-5 w-5" />
              </div>
              <span className="text-xl font-bold">Democrazia 2.0</span>
            </div>
            <p className="text-slate-400 mb-4">
              Riportare i cittadini al centro dei processi legislativi italiani
            </p>
            <p className="text-sm text-slate-500">
              © 2024 Democrazia 2.0. Tutti i diritti riservati.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
