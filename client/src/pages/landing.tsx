import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Vote, Users, Shield, TrendingUp } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import logoDemocrazia from "@/assets/loghi/logo_nosfondo_democrazia.png";
import logoCompleto from "@/assets/loghi/logo_completo_nosfondo_democrazia.png";

export default function Landing() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isGitHubEnabled = import.meta.env.VITE_ENABLE_GITHUB_AUTH === "true";

  const loginMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/login", {
        email,
        password,
      });
      return response.json();
    },
    onSuccess: () => {
      setPassword("");
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: () => {
      toast({
        title: "Accesso non riuscito",
        description: "Verifica email e password e riprova.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    loginMutation.mutate();
  };

  const scrollToLogin = () => {
    document.getElementById("login-card")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-institutional-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img
                src={logoDemocrazia}
                alt="Democrazia 2.0"
                className="h-12 w-auto"
              />
              <div>
                <h1 className="text-xl font-bold text-slate-900">Democrazia 2.0</h1>
                <p className="text-sm text-slate-500">Partecipazione Legislativa</p>
              </div>
            </div>
            <Button onClick={scrollToLogin} className="bg-institutional-500 hover:bg-institutional-600">
              Accedi
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
            <div className="text-center">
              <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
                 La tua voce che conta
                <span className="block text-institutional-500">nelle decisioni legislative</span>
              </h1>
              <p className="text-xl text-slate-700 max-w-3xl mx-auto mb-4">
                Le leggi vengono approvate, i decreti entrano in vigore, ma l'opinione dei cittadini resta
                frammentata, episodica, invisibile.
              </p>
              <p className="text-base text-slate-600 max-w-3xl mx-auto mb-3">
                Sondaggi, social, proteste: rumore, non misura.
              </p>
              <p className="text-base text-slate-600 max-w-3xl mx-auto mb-8">
                Democrazia 2.0 nasce per colmare questo vuoto.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Button
                  onClick={scrollToLogin}
                  size="lg"
                  className="bg-institutional-500 hover:bg-institutional-600 text-lg px-8 py-4"
                >
                  Inizia a Partecipare
                </Button>
                {isGitHubEnabled ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => window.location.href = "/api/auth/github"}
                    className="text-lg px-8 py-4"
                  >
                    Accedi con GitHub
                  </Button>
                ) : null}
              </div>
            </div>

            <Card id="login-card" className="shadow-lg border-slate-200">
              <CardHeader>
                <CardTitle>Accedi</CardTitle>
                <CardDescription>
                  Entra nella piattaforma e inizia un percorso di voto consapevole.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="nome@dominio.it"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-institutional-500 hover:bg-institutional-600"
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? "Accesso in corso..." : "Accedi"}
                  </Button>
                </form>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                {isGitHubEnabled ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => window.location.href = "/api/auth/github"}
                  >
                    Accedi con GitHub
                  </Button>
                ) : null}
                <p className="text-xs text-slate-500 text-center">
                  Accesso sicuro con sessione locale e token firmato.
                </p>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <img
              src={logoCompleto}
              alt="Democrazia 2.0"
              className="h-[450px] w-auto mx-auto mb-4 -mt-24"
            />
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Misuriamo l'opinione pubblica nel tempo delle decisioni.
            </h2>
            <p className="text-slate-600 mb-8">
              Democrazia 2.0 nasce per rendere visibile un consenso oggi frammentato.
            </p>
          </div>
          <div className="max-w-4xl mx-auto">
            <ul className="space-y-3 text-base text-slate-700 text-center">
              <li>• Raccogliamo testi di legge e decreti ufficiali.</li>
              <li>• Permettiamo ai cittadini di esprimere un voto consapevole.</li>
              <li>• Distinguiamo tra <strong>orientamento civico (DDL)</strong> e <strong>giudizio politico (DL)</strong>.</li>
              <li>• Rendiamo il risultato visibile e consultabile da tutti.</li>
            </ul>
            <p className="mt-6 text-center text-slate-700 font-semibold">
              Nessun automatismo. Nessuna delega. Solo dati civici aperti.
            </p>
          </div>
        </div>
      </section>

      {/* DDL vs DL Section */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="text-xl">DDL — Disegni di legge in discussione</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-slate-600 text-center">
                <p>
                  Il tuo voto indica un <strong>orientamento civico preventivo</strong>.
                  Serve a mostrare cosa pensano i cittadini prima che una legge venga approvata.
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="text-xl">DL — Decreti-legge gia' in vigore</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-slate-600 text-center">
                <p>
                  Il tuo voto esprime un <strong>giudizio politico</strong>.
                  Serve a valutare l'uso del potere d'urgenza, dopo che e' stato esercitato.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">
            Come funziona Democrazia 2.0
          </h2>
          <p className="text-center text-slate-600 max-w-3xl mx-auto mb-12">
            Un percorso semplice per trasformare il testo di legge in una scelta consapevole.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center">
              <CardHeader>
                <div className="w-12 h-12 bg-institutional-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="text-institutional-500 h-6 w-6" />
                </div>
                <CardTitle className="text-lg">Testo Ufficiale, Linguaggio Chiaro</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Il testo di legge e' centrale. Lo rendiamo leggibile senza tradirne il contenuto.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="w-12 h-12 bg-approval-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Users className="text-approval-500 h-6 w-6" />
                </div>
                <CardTitle className="text-lg">AI Guidata sul Testo</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  L'AI risponde solo sul contenuto ufficiale: niente opinioni, solo chiarezza.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Vote className="text-yellow-600 h-6 w-6" />
                </div>
                <CardTitle className="text-lg">Mini‑quiz di Comprensione</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Un test rapido alza la qualita' del dato e riduce l'effetto emotivo.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="text-blue-500 h-6 w-6" />
                </div>
                <CardTitle className="text-lg">Termometro del Sentiment</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Misuriamo consenso o dissenso sul merito, tema per tema, con dati affidabili.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Memory Section */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-slate-900 mb-4">
                Il tuo voto non decide la legge.
                <span className="block">Ma cambia la memoria democratica.</span>
              </h3>
              <p className="text-slate-600 mb-4 leading-relaxed">
                Democrazia 2.0 non sostituisce le istituzioni. Le affianca.
              </p>
              <p className="text-slate-600 leading-relaxed">
                Ogni voto contribuisce a costruire uno storico pubblico: cosa pensavano i cittadini,
                cosa hanno deciso le istituzioni, quando le due cose coincidono, quando no.
              </p>
              <p className="text-slate-600 mt-4 font-medium">
                La democrazia non e' solo decisione. E' responsabilita' nel tempo.
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-slate-200 text-center">
              <h4 className="text-lg font-semibold text-slate-900 mb-3">Storico civico aperto</h4>
              <ul className="space-y-3 text-slate-600">
                <li>• Cosa pensavano i cittadini</li>
                <li>• Cosa hanno deciso le istituzioni</li>
                <li>• Dove si incontrano, dove si allontanano</li>
                <li>• Confronto nel tempo, tema per tema</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Manifesto Section */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-2xl md:text-3xl font-semibold leading-relaxed">
            Se il consenso resta invisibile,
            <span className="block">la democrazia si indebolisce.</span>
          </p>
          <p className="text-base md:text-lg text-slate-200 mt-4 leading-relaxed">
            Democrazia 2.0 rende visibile cio' che oggi manca: l'opinione dei cittadini
            nel momento in cui le decisioni vengono prese.
          </p>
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
              <div>
                <h2 className="text-xl font-bold">Democrazia 2.0</h2>
                <p className="text-sm text-slate-300">Il consenso informato, finalmente accessibile</p>
              </div>
            </div>
            <p className="text-slate-400 mb-8 max-w-2xl mx-auto">
              Un ponte tra cittadini e istituzioni: comprendi la legge, valuta il testo, esprimi il tuo orientamento civico.
            </p>
            <div className="space-y-2 text-sm text-slate-400">
              <p>© 2026 Democrazia 2.0. Tutti i diritti riservati.</p>
              <p>Una piattaforma di partecipazione civica digitale.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
