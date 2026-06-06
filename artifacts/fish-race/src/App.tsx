import { useEffect, useMemo, useState } from "react";
import {
  Fish,
  Trophy,
  PlusCircle,
  User,
  Home,
  LogOut,
  MapPin,
  Medal,
  CalendarDays
} from "lucide-react";
import { supabase, hasSupabase } from "./lib/supabase";
import type { Catch, Tab } from "./types";

const demoCatches: Catch[] = [
  {
    id: "1",
    user_name: "Hugo",
    fish_species: "Gädda",
    weight: 7.2,
    length: 96,
    location: "Drevviken",
    image_url:
      "https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=1200&auto=format&fit=crop",
    created_at: new Date().toISOString()
  },
  {
    id: "2",
    user_name: "Alex",
    fish_species: "Abborre",
    weight: 1.4,
    length: 43,
    location: "Skärgården",
    image_url:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1200&auto=format&fit=crop",
    created_at: new Date(Date.now() - 86400000).toISOString()
  }
];

function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [catches, setCatches] = useState<Catch[]>([]);
  const [loading, setLoading] = useState(false);

  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [name, setName] = useState(() => {
    return localStorage.getItem("fishrace_name") || "Hugo";
  });

  const [fishSpecies, setFishSpecies] = useState("Gädda");
  const [weight, setWeight] = useState("");
  const [length, setLength] = useState("");
  const [location, setLocation] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const leaderboard = useMemo(() => {
    return [...catches].sort((a, b) => b.weight - a.weight);
  }, [catches]);

  const totalWeight = useMemo(() => {
    return catches.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  }, [catches]);

  useEffect(() => {
    localStorage.setItem("fishrace_name", name);
  }, [name]);

  useEffect(() => {
    startApp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startApp() {
    if (hasSupabase && supabase) {
      const { data } = await supabase.auth.getSession();
      setSessionUserId(data.session?.user.id || null);

      supabase.auth.onAuthStateChange((_event, session) => {
        setSessionUserId(session?.user.id || null);
      });

      await loadCatchesFromSupabase();
    } else {
      loadCatchesFromLocal();
    }
  }

  function loadCatchesFromLocal() {
    const saved = localStorage.getItem("fishrace_catches");
    if (saved) {
      setCatches(JSON.parse(saved));
    } else {
      setCatches(demoCatches);
      localStorage.setItem("fishrace_catches", JSON.stringify(demoCatches));
    }
  }

  async function loadCatchesFromSupabase() {
    if (!supabase) return;

    setLoading(true);

    const { data, error } = await supabase
      .from("catches")
      .select("*")
      .order("created_at", { ascending: false });

    setLoading(false);

    if (error) {
      console.error(error);
      loadCatchesFromLocal();
      return;
    }

    if (data && data.length > 0) {
      setCatches(data as Catch[]);
    } else {
      setCatches(demoCatches);
    }
  }

  async function signUp() {
    if (!supabase) return alert("Supabase är inte kopplat än.");

    if (!email || !password) {
      alert("Skriv email och lösenord.");
      return;
    }

    const { error } = await supabase.auth.signUp({
      email,
      password
    });

    if (error) {
      alert(error.message);
      return;
    }

    alert("Konto skapat. Kolla email om Supabase kräver bekräftelse.");
  }

  async function signIn() {
    if (!supabase) return alert("Supabase är inte kopplat än.");

    if (!email || !password) {
      alert("Skriv email och lösenord.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      alert(error.message);
      return;
    }

    await loadCatchesFromSupabase();
  }

  async function signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }

    setSessionUserId(null);
  }

  async function addCatch() {
    const parsedWeight = Number(weight.replace(",", "."));
    const parsedLength = Number(length.replace(",", "."));

    if (!fishSpecies || !parsedWeight || !parsedLength) {
      alert("Fyll i fiskart, vikt och längd.");
      return;
    }

    const newCatch: Catch = {
      id: crypto.randomUUID(),
      user_id: sessionUserId,
      user_name: name || "Fiskare",
      fish_species: fishSpecies,
      weight: parsedWeight,
      length: parsedLength,
      location,
      image_url: imageUrl,
      created_at: new Date().toISOString()
    };

    if (hasSupabase && supabase && sessionUserId) {
      const { data, error } = await supabase
        .from("catches")
        .insert({
          user_id: sessionUserId,
          user_name: newCatch.user_name,
          fish_species: newCatch.fish_species,
          weight: newCatch.weight,
          length: newCatch.length,
          location: newCatch.location,
          image_url: newCatch.image_url
        })
        .select()
        .single();

      if (error) {
        alert(error.message);
        return;
      }

      setCatches([data as Catch, ...catches]);
    } else {
      const updated = [newCatch, ...catches];
      setCatches(updated);
      localStorage.setItem("fishrace_catches", JSON.stringify(updated));
    }

    setFishSpecies("Gädda");
    setWeight("");
    setLength("");
    setLocation("");
    setImageUrl("");
    setImagePreview(null);
    setTab("home");
  }

  function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setImageUrl(dataUrl);
      setImagePreview(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  function deleteCatch(id: string) {
    const updated = catches.filter((item) => item.id !== id);
    setCatches(updated);
    localStorage.setItem("fishrace_catches", JSON.stringify(updated));
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="logo">
            <Fish size={26} />
          </div>
          <div>
            <h1>FishRace</h1>
            <p>Fånga. Logga. Tävla.</p>
          </div>
        </div>

        {sessionUserId && (
          <button className="iconButton" onClick={signOut}>
            <LogOut size={18} />
          </button>
        )}
      </header>

      <main className="content">
        {tab === "home" && (
          <section>
            <div className="hero">
              <h2>Din fiskelogg</h2>
              <p>
                Lägg in dina fångster, jämför med vänner och se vem som leder.
              </p>

              <div className="statsGrid">
                <div className="statCard">
                  <span>Fångster</span>
                  <strong>{catches.length}</strong>
                </div>
                <div className="statCard">
                  <span>Total vikt</span>
                  <strong>{totalWeight.toFixed(1)} kg</strong>
                </div>
                <div className="statCard">
                  <span>Störst fisk</span>
                  <strong>
                    {leaderboard[0] ? `${leaderboard[0].weight} kg` : "0 kg"}
                  </strong>
                </div>
              </div>

              <button className="primaryButton" onClick={() => setTab("add")}>
                <PlusCircle size={18} />
                Lägg till fångst
              </button>
            </div>

            <div className="sectionTitle">
              <h3>Senaste fångster</h3>
              {loading && <span>Laddar...</span>}
            </div>

            <div className="feed">
              {catches.map((item) => (
                <CatchCard
                  key={item.id}
                  item={item}
                  canDelete={!hasSupabase}
                  onDelete={() => deleteCatch(item.id)}
                />
              ))}
            </div>
          </section>
        )}

        {tab === "add" && (
          <section className="card">
            <h2>Lägg till fångst</h2>
            <p className="muted">
              Skriv in fisken du fick. Bildlänk är frivilligt.
            </p>

            <label>Ditt namn</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />

            <label>Fiskart</label>
            <input
              value={fishSpecies}
              onChange={(e) => setFishSpecies(e.target.value)}
              placeholder="T.ex. Gädda"
            />

            <label>Vikt i kg</label>
            <input
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              inputMode="decimal"
              placeholder="T.ex. 5.4"
            />

            <label>Längd i cm</label>
            <input
              value={length}
              onChange={(e) => setLength(e.target.value)}
              inputMode="decimal"
              placeholder="T.ex. 88"
            />

            <label>Plats</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="T.ex. Drevviken"
            />

            <label>Foto</label>
            <label className="imagePicker">
              {imagePreview ? (
                <img src={imagePreview} alt="Förhandsgranskning" className="imagePickerPreview" />
              ) : (
                <div className="imagePickerPlaceholder">
                  <Fish size={28} />
                  <span>Välj eller ta ett foto</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImagePick}
                style={{ display: "none" }}
              />
            </label>

            <button className="primaryButton full" onClick={addCatch}>
              Spara fångst
            </button>
          </section>
        )}

        {tab === "leaderboard" && (
          <section>
            <div className="sectionTitle">
              <h2>Leaderboard</h2>
              <Trophy size={24} />
            </div>

            <div className="leaderboard">
              {leaderboard.map((item, index) => (
                <div className="leaderRow" key={item.id}>
                  <div className="rank">
                    {index === 0 ? <Medal size={20} /> : index + 1}
                  </div>
                  <div>
                    <strong>{item.user_name}</strong>
                    <p>
                      {item.fish_species} · {item.length} cm
                    </p>
                  </div>
                  <strong>{item.weight} kg</strong>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "competitions" && (
          <section>
            <h2>Tävlingar</h2>

            <div className="competitionCard">
              <div className="competitionIcon">
                <Trophy size={28} />
              </div>
              <h3>Största gäddan i helgen</h3>
              <p>
                Den som lägger upp tyngsta gäddan innan söndag kväll vinner.
              </p>
              <div className="competitionMeta">
                <span>
                  <CalendarDays size={15} />
                  Slutar söndag
                </span>
                <span>
                  <Fish size={15} />
                  Gädda
                </span>
              </div>
            </div>

            <div className="competitionCard">
              <div className="competitionIcon">
                <Trophy size={28} />
              </div>
              <h3>Abborre-race</h3>
              <p>
                Flest abborrar på en dag. Perfekt för kompisgäng och lag.
              </p>
              <div className="competitionMeta">
                <span>
                  <CalendarDays size={15} />
                  24 timmar
                </span>
                <span>
                  <Fish size={15} />
                  Abborre
                </span>
              </div>
            </div>
          </section>
        )}

        {tab === "profile" && (
          <section className="card">
            <h2>Profil</h2>

            <label>Namn</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />

            <div className="profileStats">
              <div>
                <span>Fångster</span>
                <strong>
                  {catches.filter((item) => item.user_name === name).length}
                </strong>
              </div>
              <div>
                <span>Största fisk</span>
                <strong>
                  {Math.max(
                    0,
                    ...catches
                      .filter((item) => item.user_name === name)
                      .map((item) => item.weight)
                  ).toFixed(1)}{" "}
                  kg
                </strong>
              </div>
            </div>

            <div className="loginBox">
              <h3>Supabase login</h3>

              {!hasSupabase && (
                <p className="warning">
                  Supabase är inte kopplat än. Appen funkar ändå lokalt på
                  telefonen.
                </p>
              )}

              {sessionUserId ? (
                <p className="success">Du är inloggad.</p>
              ) : (
                <>
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    type="email"
                  />
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Lösenord"
                    type="password"
                  />

                  <div className="buttonRow">
                    <button onClick={signIn}>Logga in</button>
                    <button onClick={signUp}>Skapa konto</button>
                  </div>
                </>
              )}
            </div>
          </section>
        )}
      </main>

      <nav className="bottomNav">
        <button
          className={tab === "home" ? "active" : ""}
          onClick={() => setTab("home")}
        >
          <Home size={20} />
          Hem
        </button>
        <button
          className={tab === "add" ? "active" : ""}
          onClick={() => setTab("add")}
        >
          <PlusCircle size={20} />
          Lägg till
        </button>
        <button
          className={tab === "leaderboard" ? "active" : ""}
          onClick={() => setTab("leaderboard")}
        >
          <Trophy size={20} />
          Topplista
        </button>
        <button
          className={tab === "competitions" ? "active" : ""}
          onClick={() => setTab("competitions")}
        >
          <Fish size={20} />
          Race
        </button>
        <button
          className={tab === "profile" ? "active" : ""}
          onClick={() => setTab("profile")}
        >
          <User size={20} />
          Profil
        </button>
      </nav>
    </div>
  );
}

function CatchCard({
  item,
  canDelete,
  onDelete
}: {
  item: Catch;
  canDelete: boolean;
  onDelete: () => void;
}) {
  return (
    <article className="catchCard">
      {item.image_url ? (
        <img src={item.image_url} alt={item.fish_species} />
      ) : (
        <div className="placeholderImage">
          <Fish size={42} />
        </div>
      )}

      <div className="catchBody">
        <div className="catchTop">
          <div>
            <h3>{item.fish_species}</h3>
            <p>Fångad av {item.user_name}</p>
          </div>
          <strong>{item.weight} kg</strong>
        </div>

        <div className="catchDetails">
          <span>{item.length} cm</span>
          {item.location && (
            <span>
              <MapPin size={14} />
              {item.location}
            </span>
          )}
        </div>

        <p className="dateText">
          {new Date(item.created_at).toLocaleDateString("sv-SE")}
        </p>

        {canDelete && (
          <button className="deleteButton" onClick={onDelete}>
            Ta bort
          </button>
        )}
      </div>
    </article>
  );
}

export default App;
