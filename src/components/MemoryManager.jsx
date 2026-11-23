import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { getMemoryProfile, saveMemoryProfile } from "../services/memoryService";

const MEMORY_GROUPS = [
  { title: "🎯 Goals", fields: ["goals"] },
  {
    title: "📚 Current Focus",
    fields: ["studyHabits", "learningPreferences"],
  },
  {
    title: "🌱 Growth Areas",
    fields: ["personalChallenges", "hobbies"],
  },
  {
    title: "🔥 Motivation",
    fields: ["motivationSources", "dreams", "importantPeople"],
  },
  {
    title: "🌙 Preferences",
    fields: ["preferences", "lifestylePreferences"],
  },
  { title: "About You", fields: ["name", "profession"] },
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

  return (
    <section className="memory-management" aria-label="Saved memories">
      {error ? (
        <p className="journey-state" role="alert">
          {error}
        </p>
      ) : null}
      {status ? (
        <p className="journey-state" role="status">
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
              <section className="journey-card" key={group.title}>
                <h3>{group.title}</h3>
                <ul className="memory-item-list">
                  {items.map((item) => {
                    const isEditing =
                      editing?.field === item.field &&
                      editing?.index === item.index;
                    const label = MEMORY_FIELD_LABELS[item.field];

                    return (
                      <li key={`${item.field}-${item.index}`}>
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
                              onClick={() => setEditing(null)}
                              disabled={isSaving}
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <>
                            <span>{item.text}</span>
                            <div className="memory-item-actions">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditing({
                                    field: item.field,
                                    index: item.index,
                                    value: item.text,
                                  })
                                }
                                disabled={isSaving}
                                aria-label={`Edit ${label}: ${item.text}`}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(item)}
                                disabled={isSaving}
                                aria-label={`Delete ${label}: ${item.text}`}
                              >
                                Delete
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
          <div className="journey-empty">
            <p>
              Sakhi is still learning about you. Share something in chat and
              she may save it here when it could help in future conversations.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default MemoryManager;
