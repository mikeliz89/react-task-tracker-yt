let activePresence = null;

export function registerOnlinePresence(uid, removePresence) {
    const presence = { uid, removePresence };
    activePresence = presence;

    return () => {
        if (activePresence === presence) activePresence = null;
    };
}

export async function removeOnlinePresence(uid) {
    if (activePresence?.uid === uid) {
        await activePresence.removePresence();
    }
}
