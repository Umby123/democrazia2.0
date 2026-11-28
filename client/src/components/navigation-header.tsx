import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import logoDemocrazia from "@/assets/loghi/logo_nosfondo_democrazia.png";
import { Link } from "wouter";
import { Megaphone, Users } from "lucide-react";

export default function NavigationHeader() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
  });

  return (
    <nav className="bg-white shadow-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex-shrink-0">
              <img
                src={logoDemocrazia}
                alt="Democrazia 2.0"
                className="h-14 w-auto"
              />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-500">Partecipazione Legislativa informata</h1>
              <p className="text-sm text-slate-500"></p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <Link
              href="/parlamentari"
              className="hidden sm:inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-institutional-600"
            >
              <Users className="h-4 w-4" />
              Parlamentari
            </Link>
            <Link
              href="/proposte-cittadine"
              className="hidden sm:inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-institutional-600"
            >
              <Megaphone className="h-4 w-4" />
              Proposte cittadine
            </Link>

            {/*
            <button className="relative p-2 text-slate-500 hover:text-slate-700">
              <Bell className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-rejection-500 rounded-full"></span>
            </button>
            */}

            <div className="flex items-center space-x-3">
              {user?.profileImageUrl ? (
                <img 
                  src={user.profileImageUrl} 
                  alt="Profilo utente" 
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 bg-slate-300 rounded-full flex items-center justify-center">
                  <span className="text-sm text-slate-600">
                    {user?.firstName?.[0] || user?.email?.[0] || 'U'}
                  </span>
                </div>
              )}
              <span className="text-sm font-medium text-slate-700">
                {user?.firstName && user?.lastName 
                  ? `${user.firstName} ${user.lastName}`
                  : user?.email || 'Utente'
                }
              </span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
              >
                Esci
              </Button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
