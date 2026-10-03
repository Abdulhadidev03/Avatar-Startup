"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "../dashboard-icons";
import { IntegrationLogo } from "../integration-logo";

export type AdProviderId = "meta-ads" | "google-ads";

type AdConnection = {
  connected: boolean;
  account?: string;
  lastSync?: string;
};

export type AdConnectionState = Record<AdProviderId, AdConnection>;

const STORAGE_KEY = "ruhana.ad-connections.v1";
const CHANGE_EVENT = "ruhana:ad-connections";

const emptyConnections: AdConnectionState = {
  "meta-ads": { connected: false },
  "google-ads": { connected: false },
};

export const adProviders = [
  {
    id: "meta-ads" as const,
    name: "Meta Ads",
    mark: "M",
    description: "Facebook and Instagram campaigns, creatives, and promoted products.",
    account: "Ruhana Meta workspace",
  },
  {
    id: "google-ads" as const,
    name: "Google Ads",
    mark: "G",
    description: "Search, Shopping, Display, Performance Max, and YouTube campaign context.",
    account: "Ruhana Google Ads",
  },
];

export function readAdConnections(): AdConnectionState {
  if (typeof window === "undefined") return emptyConnections;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return emptyConnections;
    const parsed = JSON.parse(stored) as Partial<AdConnectionState>;
    return {
      "meta-ads": { ...emptyConnections["meta-ads"], ...parsed["meta-ads"] },
      "google-ads": { ...emptyConnections["google-ads"], ...parsed["google-ads"] },
    };
  } catch {
    return emptyConnections;
  }
}

function persistAdConnections(next: AdConnectionState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The prototype remains usable when browser storage is unavailable.
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function useAdConnections() {
  const [connections, setConnections] = useState<AdConnectionState>(emptyConnections);
  const [connectingId, setConnectingId] = useState<AdProviderId | null>(null);

  useEffect(() => {
    const sync = () => setConnections(readAdConnections());
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const connect = useCallback(async (id: AdProviderId) => {
    setConnectingId(id);
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    const provider = adProviders.find((item) => item.id === id);
    const next = {
      ...readAdConnections(),
      [id]: {
        connected: true,
        account: provider?.account ?? "Connected ad account",
        lastSync: "Campaigns synced just now",
      },
    };
    persistAdConnections(next);
    setConnections(next);
    setConnectingId(null);
  }, []);

  const disconnect = useCallback((id: AdProviderId) => {
    const next = { ...readAdConnections(), [id]: { connected: false } };
    persistAdConnections(next);
    setConnections(next);
  }, []);

  return { connections, connectingId, connect, disconnect };
}

export function AdConnectionsPanel({ placement = "builder" }: { placement?: "builder" | "settings" }) {
  const { connections, connectingId, connect, disconnect } = useAdConnections();

  return (
    <section className={`ruh-ad-context-panel ruh-ad-context-panel--${placement}${placement === "settings" ? " ruh-settings-panel" : ""}`}>
      <div className="ruh-ad-context-heading">
        <div>
          <p className="ruh-kicker">Campaign context · Optional</p>
          <h3>Connect the channels bringing visitors here</h3>
          <p>Ruhana can use the campaign, creative, and promoted product before the visitor asks a question.</p>
        </div>
        <span>Workspace-wide</span>
      </div>

      <div className="ruh-ad-provider-grid">
        {adProviders.map((provider) => {
          const connection = connections[provider.id];
          const connecting = connectingId === provider.id;
          return (
            <article className={connection.connected ? "is-connected" : ""} key={provider.id}>
              <div className="ruh-ad-provider-copy">
                <span className={`ruh-ad-provider-mark is-${provider.id}`} aria-hidden="true"><IntegrationLogo id={provider.id} /></span>
                <div>
                  <div className="ruh-ad-provider-title">
                    <h4>{provider.name}</h4>
                    {connection.connected ? <span><Icon name="check" width="12" height="12" />Connected</span> : null}
                  </div>
                  <p>{provider.description}</p>
                  <small>{connection.connected ? `${connection.account} · ${connection.lastSync}` : "Connect now or add it later from Integrations."}</small>
                </div>
              </div>
              <button
                type="button"
                disabled={connecting}
                onClick={() => connection.connected ? disconnect(provider.id) : void connect(provider.id)}
              >
                {connecting ? <><span className="ruh-progress-spinner" />Connecting…</> : connection.connected ? "Disconnect" : "Connect"}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
