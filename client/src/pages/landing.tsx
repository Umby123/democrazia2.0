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
            <div className="text-center lg:text-left">
              <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
                La tua voce conta
                <span className="block text-institutional-500">nelle decisioni legislative</span>
              </h1>
              <p className="text-xl text-slate-700 max-w-3xl mx-auto lg:mx-0 mb-5">
                Democrazia 2.0 rende accessibile cio' che prima era ermetico: il testo di legge.
                Qui impari, comprendi e poi esprimi il tuo orientamento in modo consapevole.
              </p>
              <p className="text-base text-slate-600 max-w-3xl mx-auto lg:mx-0 mb-8">
                E' una consultazione civica non vincolante, un vero termometro del consenso informato,
                tema per tema, dettaglio per dettaglio.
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

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">
            Perché è una svolta democratica
          </h2>
          <p className="text-center text-slate-600 max-w-3xl mx-auto mb-12">
            Un ponte tra cittadini e Parlamento: comprensione reale, dati di qualita' e partecipazione informata.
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

      {/* Impact Section */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <h3 className="text-2xl font-bold text-slate-900 mb-4">
                Dal linguaggio tecnico alla comprensione civica
              </h3>
              <p className="text-slate-600 mb-4 leading-relaxed">
                Democrazia 2.0 forma cittadini consapevoli: non semplifica la legge, la rende leggibile.
                L'AI lavora sul testo ufficiale e un breve test garantisce una comprensione minima prima del voto.
              </p>
              <p className="text-slate-600 leading-relaxed">
                Questo crea un termometro del sentiment credibile, utile a misurare il consenso informato
                sui temi reali e non sulle polemiche.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-center">
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <div className="text-3xl font-bold text-institutional-500 mb-2">100%</div>
                <div className="text-slate-600">Testo ufficiale al centro</div>
              </div>
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <div className="text-3xl font-bold text-approval-500 mb-2">Qualita'</div>
                <div className="text-slate-600">Voto consapevole prima di esprimersi</div>
              </div>
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <div className="text-3xl font-bold text-blue-500 mb-2">24/7</div>
                <div className="text-slate-600">Accesso sempre disponibile</div>
              </div>
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <div className="text-3xl font-bold text-yellow-500 mb-2">Sentiment</div>
                <div className="text-slate-600">Misurazione tema per tema</div>
              </div>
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
