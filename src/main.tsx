import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'
import { APP_UPDATED_FLAG_KEY } from '@/lib/pwaUpdate'

const UPDATE_CHECK_INTERVAL = 60 * 1000; // 1 minuto

// Registra o Service Worker e recarrega a página assim que uma nova versão
// assumir o controle (o novo SW faz skipWaiting/clients.claim() sozinho,
// mas o bundle JS já carregado na memória da aba só é trocado com um reload).
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    // O navegador só rechecaria o Service Worker sozinho de vez em quando
    // (geralmente só numa navegação nova) - quem deixa o PWA instalado
    // aberto sem navegar nunca veria uma atualização sem isso. Rechecando
    // aqui, a versão nova é baixada, instalada e assume o controle
    // automaticamente, sem precisar de nenhuma ação do usuário.
    const checkForUpdate = () => {
      registration.update().catch(() => {
        // sem internet ou falha de rede; tenta de novo no próximo ciclo.
      });
    };

    setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    });
    window.addEventListener('focus', checkForUpdate);
  },
})

let hasReloaded = false;

// Evita recarregar em cima de alguém digitando num campo ou com um diálogo
// aberto (ex: buscando um livro pra adicionar no sorteio do clube) - um
// reload nesse momento apaga o que a pessoa tava preenchendo sem aviso.
const isSafeToReload = () => {
  const active = document.activeElement;
  const isEditing =
    active instanceof HTMLElement &&
    (active.tagName === 'INPUT' ||
      active.tagName === 'TEXTAREA' ||
      active.tagName === 'SELECT' ||
      active.isContentEditable);
  const dialogOpen = document.querySelector('[role="dialog"], [role="alertdialog"]') !== null;
  return !isEditing && !dialogOpen;
};

const reloadForUpdate = () => {
  if (hasReloaded) return;
  hasReloaded = true;
  try {
    sessionStorage.setItem(APP_UPDATED_FLAG_KEY, '1');
  } catch {
    // sessionStorage indisponível; o reload ainda funciona normalmente.
  }
  window.location.reload();
};

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hasReloaded) return;

    if (isSafeToReload()) {
      reloadForUpdate();
      return;
    }

    // Adia o reload e vai rechecando até não ter mais ninguém digitando/com
    // diálogo aberto - a atualização já foi baixada e instalada, só falta
    // trocar o bundle em memória da aba num momento seguro.
    const retry = setInterval(() => {
      if (hasReloaded) {
        clearInterval(retry);
        return;
      }
      if (isSafeToReload()) {
        clearInterval(retry);
        reloadForUpdate();
      }
    }, 3000);
  });
}

createRoot(document.getElementById("root")!).render(<App />);
