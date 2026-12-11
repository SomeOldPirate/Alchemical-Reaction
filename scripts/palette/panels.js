import { SETTINGS, getSetting } from "../constants.js";
import { StageSceneData } from "../scene-flags.js";
import { getMoods } from "../moods/data.js";
import { getMembers } from "../party-roster.js";

/**
 * Context for each GM palette panel. Each builder reads live documents and settings, so a
 * panel is always current when it is drawn.
 */

const sceneLabel = scene => scene.navName || scene.name;

/** Scenes: the navigation bar's scenes in its order, then the rest by name. */
export function scenesContext() {
  const viewed = game.scenes.viewed?.id;
  const row = scene => ({
    id: scene.id,
    name: sceneLabel(scene),
    active: scene.active,
    viewed: scene.id === viewed,
    stage: StageSceneData.isStageScene(scene)
  });
  const all = game.scenes.contents;
  const nav = all.filter(s => s.navigation).sort((a, b) => (a.navOrder - b.navOrder) || a.name.localeCompare(b.name));
  const other = all.filter(s => !s.navigation).sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  return {
    groups: [
      { label: "ALCHEMICAL_REACTION.Palette.scenes.Navigation", rows: nav.map(row) },
      { label: "ALCHEMICAL_REACTION.Palette.scenes.Other", rows: other.map(row) }
    ].filter(g => g.rows.length),
    filter: all.length > 8
  };
}

/** Moods for the viewed scene and for any scene; the full list has the rest. */
export function moodsContext() {
  const scene = game.scenes.viewed;
  const active = getSetting(SETTINGS.ACTIVE_MOOD);
  const activeId = (active?.sceneId === scene?.id) ? active?.moodId : null;
  const moods = getMoods();
  const row = m => ({ id: m.id, name: m.name, active: m.id === activeId });
  const groups = [
    { label: "ALCHEMICAL_REACTION.Mood.Manager.ThisScene", rows: moods.filter(m => scene && (m.scene === scene.id)).map(row) },
    { label: "ALCHEMICAL_REACTION.Mood.Manager.AnyScene", rows: moods.filter(m => !m.scene).map(row) }
  ].filter(g => g.rows.length);
  return {
    groups,
    hasActive: !!activeId,
    others: moods.filter(m => m.scene && (m.scene !== scene?.id)).length,
    filter: moods.length > 8
  };
}

/** Playlists with their tracks; expanded ones show tracks. */
export function musicContext(expanded) {
  const playlists = game.playlists.contents.sort((a, b) => (b.playing - a.playing) || a.name.localeCompare(b.name, game.i18n.lang));
  return {
    rows: playlists.map(p => ({
      id: p.id,
      name: p.name,
      playing: p.playing,
      expanded: expanded.has(p.id),
      sounds: expanded.has(p.id) ? p.sounds.contents
        .sort((a, b) => (a.sort - b.sort) || a.name.localeCompare(b.name))
        .map(s => ({ id: s.id, name: s.name, playing: s.playing })) : []
    })),
    anyPlaying: game.playlists.playing.length > 0,
    filter: playlists.length > 8
  };
}

/** The strip's members, then every other actor the GM could add. */
export function partyContext() {
  const members = getMembers();
  const ids = new Set(members.map(a => a.id));
  const row = a => ({ id: a.id, name: a.name, img: a.img, type: game.i18n.localize(CONFIG.Actor.typeLabels?.[a.type] ?? a.type) });
  const others = game.actors.contents
    .filter(a => !ids.has(a.id))
    .sort((a, b) => (b.hasPlayerOwner - a.hasPlayerOwner) || a.name.localeCompare(b.name, game.i18n.lang));
  return {
    members: members.map(row),
    others: others.map(row),
    collapsed: !!getSetting(SETTINGS.STRIP_COLLAPSED),
    filter: others.length > 8
  };
}
