"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Product = {
    id: string;
    name: string;
    category: string;
    price: number;
    description: string;
};

type ChatMessage = {
    id: string;
    role: "user" | "assistant";
    text: string;
    suggestions?: Product[];
};

export default function PlaygroundPage() {
    const [input, setInput] = React.useState("");
    const [messages, setMessages] = React.useState<ChatMessage[]>([
        { id: crypto.randomUUID(), role: "assistant", text: "Hi! Ask me for product ideas and I’ll suggest a few options." },
    ]);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const scrollRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }, [messages.length]);

    async function send() {
        if (!input.trim() || loading) return;
        const user: ChatMessage = { id: crypto.randomUUID(), role: "user", text: input };
        setMessages((m) => [...m, user]);
        setInput("");
        setLoading(true);
        setError(null);
        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt: user.text }),
            });
            const data = await res.json();
            const assistant: ChatMessage = {
                id: crypto.randomUUID(),
                role: "assistant",
                text: data?.text ?? data?.result ?? "",
                suggestions: data?.suggestions ?? [],
            };
            setMessages((m) => [...m, assistant]);
        } catch (e: any) {
            setError(e?.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex h-[calc(100dvh-5rem)] flex-col gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Playground</h1>

            <div ref={scrollRef} className="flex-1 overflow-y-auto rounded-md border p-3">
                <div className="grid gap-4">
                    {messages.map((m) => (
                        <div key={m.id} className={m.role === "user" ? "ml-auto max-w-[80%]" : "mr-auto max-w-[80%]"}>
                            <div className={
                                m.role === "user"
                                    ? "rounded-lg bg-primary text-primary-foreground px-3 py-2 text-sm"
                                    : "rounded-lg bg-accent text-accent-foreground px-3 py-2 text-sm"
                            }>
                                {m.text}
                            </div>
                            {m.role === "assistant" && m.suggestions && m.suggestions.length > 0 ? (
                                <div className="mt-2 grid gap-2">
                                    {m.suggestions.map((p) => (
                                        <div key={p.id} className="rounded-md border p-3">
                                            <div className="text-sm font-medium">{p.name}</div>
                                            <div className="text-xs text-muted-foreground">{p.category} • ${p.price.toFixed(2)}</div>
                                            <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    ))}
                </div>
            </div>

            {error ? <div className="text-sm text-destructive">{error}</div> : null}

            <div className="flex items-center gap-2">
                <Input
                    placeholder="Type a message..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && send()}
                />
                <Button onClick={send} disabled={loading || !input.trim()}>
                    {loading ? "Sending..." : "Send"}
                </Button>
            </div>
        </div>
    );
}


