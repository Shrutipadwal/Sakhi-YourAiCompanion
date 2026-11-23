import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { getMemoryProfile, saveMemoryProfile } from "../services/memoryService";

const MEMORY_GROUPS = [
  { title: "Goals", icon: "✦", fields: ["goals"] },
  {
    title: "Current focus",
    icon: "◉",
    fields: ["studyHabits", "learningPreferences"],
  },
  {
    title: "Growth areas",
    icon: "↗",
    fields: ["personalChallenges", "hobbies"],
  },
  {
    title: "Motivation",
    icon: "♡",
    fields: ["motivationSources", "dreams", "importantPeople"],
  },
  {
    title: "Preferences",
    icon: "☼",
    fields: ["preferences", "lifestylePreferences"],
  },
  { title: "About you", icon: "☺", fields: ["name", "profession"] },
];

const MEMORY_FIELD_LABELS = {
  goals: "goal",
  studyHabits: "study habit",
  learningPreferences: "learning preference",
  personalChallenges: "growth area",
  hobbies: "interest",
  motivationSources: "motivation",
  dreams: "dream",
  importantPeople: "important person",
  preferences: "preference",
  lifestylePreferences: "lifestyle preference",
  name: "name",
  profession: "profession",
};

function getMemoryItems(profile, fields) {
  return fields.flatMap((field) => {
    const value = profile[field];
    const values = Array.isArray(value)
      ? value
      : typeof value === "string" && value.trim()
        ? [value]
        : [];

    return values.map((text, index) => ({ field, index, text }));
  });
}

function MemoryManager() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    if (!user?.uid) {
      return undefined;
    }

    let isActive = true;
    getMemoryProfile(user.uid)
      .then((savedProfile) => {
        if (isActive) {
          setProfile(savedProfile);
        }
      })
      .catch((loadError) => {
        console.error("Could not load saved memories:", loadError);
        if (isActive) {
          setError("Unable to load saved memories. Please try again.");
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [user]);

  const saveProfile = async (nextProfile, successMessage) => {
    setIsSaving(true);
    setError("");
    setStatus("");
    try {
      await saveMemoryProfile(user.uid, nextProfile);
      setProfile(nextProfile);
      setStatus(successMessage);
      return true;
    } catch (saveError) {
      console.error("Could not update saved memories:", saveError);
      setError("Unable to save that change. Please try again.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    const value = editing.value.trim();
    if (!value) {
      setError("A saved memory cannot be empty. Delete it if you no longer want it.");
      return;
    }

    const nextProfile = { ...profile };
    const currentValue = profile[editing.field];
    if (Array.isArray(currentValue)) {
      nextProfile[editing.field] = currentValue.map((item, index) =>
        index === editing.index ? value : item,
      );
    } else {
      nextProfile[editing.field] = value;
    }

    if (await saveProfile(nextProfile, "Memory updated.")) {
      setEditing(null);
    }
  };

  const handleDelete = async ({ field, index }) => {
    const nextProfile = { ...profile };
    const currentValue = profile[field];
    if (Array.isArray(currentValue)) {
      nextProfile[field] = currentValue.filter(
        (_, itemIndex) => itemIndex !== index,
      );
    } else {
      nextProfile[field] = null;
    }

    if (await saveProfile(nextProfile, "Memory deleted.")) {
      setEditing(null);
    }
  };

  if (isLoading) {
    return <p className="journey-state">Loading your journey…</p>;
  }

  if (!profile) {
    return (
      <p className="journey-state" role="alert">
        {error || "No journey data available."}
      </p>
    );
  }

  const hasMemories = MEMORY_GROUPS.some(
    (group) => getMemoryItems(profile, group.fields).length > 0,
  );
  const memoryCount = MEMORY_GROUPS.reduce(
    (total, group) => total + getMemoryItems(profile, group.fields).length,
    0,
  );

  return (
    <section className="memory-management" aria-label="Saved memories">
      <header className="memory-section-header">
        <div>
          <span className="memory-section-kicker">YOUR PROFILE</span>
          <h2>What Sakhi remembers</h2>
          <p>
            These details help Sakhi make future conversations feel more
            personal. You’re always in control.
          </p>
        </div>
        <span className="memory-total">
          <strong>{memoryCount}</strong>
          <span>{memoryCount === 1 ? "memory" : "memories"}</span>
        </span>
      </header>

      {error ? (
        <p className="memory-notice memory-notice-error" role="alert">
          {error}
        </p>
      ) : null}
      {status ? (
        <p className="memory-notice" role="status">
          {status}
        </p>
      ) : null}

      <div className="journey-card-grid">
        {hasMemories ? (
          MEMORY_GROUPS.map((group) => {
            const items = getMemoryItems(profile, group.fields);
            if (!items.length) {
              return null;
            }

            return (
              <section className="journey-card memory-card" key={group.title}>
                <header className="memory-card-header">
                  <span className="memory-group-icon" aria-hidden="true">
                    {group.icon}
                  </span>
                  <div className="memory-card-heading">
                    <h3>{group.title}</h3>
                    <span>
                      {items.length} {items.length === 1 ? "detail" : "details"}
                    </span>
                  </div>
                </header>
                <ul className="memory-item-list">
                  {items.map((item) => {
                    const isEditing =
                      editing?.field === item.field &&
                      editing?.index === item.index;
                    const label = MEMORY_FIELD_LABELS[item.field];

                    return (
                      <li
                        className="memory-item"
                        key={`${item.field}-${item.index}`}
                      >
                        {isEditing ? (
                          <form
                            className="memory-edit-form"
                            onSubmit={handleSaveEdit}
                          >
                            <input
                              autoFocus
                              value={editing.value}
                              aria-label={`Edit ${label}`}
                              onChange={(event) =>
                                setEditing((current) => ({
                                  ...current,
                                  value: event.target.value,
                                }))
                              }
                              disabled={isSaving}
                            />
                            <button type="submit" disabled={isSaving}>
                              Save
                            </button>
                            <button
                              type="button"
                              className="memory-edit-cancel"
                              onClick={() => setEditing(null)}
                              disabled={isSaving}
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <>
                            <span className="memory-item-text">
                              {item.text}
                            </span>
                            <div className="memory-item-actions">
                              <button
                                type="button"
                                className="memory-icon-button"
                                onClick={() =>
                                  setEditing({
                                    field: item.field,
                                    index: item.index,
                                    value: item.text,
                                  })
                                }
                                disabled={isSaving}
                                aria-label={`Edit ${label}: ${item.text}`}
                                title="Edit memory"
                              >
                                <svg viewBox="0 0 20 20" aria-hidden="true">
                                  <path d="m13.8 3.8 2.4 2.4M4 16l3.5-.7L16 6.8a1.7 1.7 0 0 0-2.4-2.4l-8.5 8.5L4 16Z" />
                                </svg>
                              </button>
                              <button
                                type="button"
                                className="memory-icon-button memory-delete-button"
                                onClick={() => void handleDelete(item)}
                                disabled={isSaving}
                                aria-label={`Delete ${label}: ${item.text}`}
                                title="Delete memory"
                              >
                                <svg viewBox="0 0 20 20" aria-hidden="true">
                                  <path d="M4.5 6h11M8 6V4.5h4V6m2.5 0-.7 9.5h-7L6 6m3 3v4m2-4v4" />
                                </svg>
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
        ) : (
          <div className="journey-empty memory-empty-state">
            <span className="memory-empty-art" aria-hidden="true">
              ✿
            </span>
            <div>
              <h3>Your story is just beginning</h3>
              <p>
                As you chat, Sakhi may remember helpful details about your
                goals, interests, and preferences. They’ll show up here, and
                you can change or remove them anytime.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default MemoryManager;
