import type { APIRoute } from 'astro';
import { getCourses } from '../../../lib/content';
import { TITLE_MAP } from '../../../lib/profile-cosmetics';
import {
  USER_SESSION_COOKIE,
  getSocialGraphForUser,
  getUserBySession,
  isUserPublic,
  listAllSiteUsers,
  resolveUserAvatarUrl,
} from '../../../lib/user-auth';
import { computeUserFullStats } from '../../../lib/user-stats';
import { json } from '../auth/_util';

export const GET: APIRoute = async ({ url, cookies }) => {
  const viewer = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  const query = String(url.searchParams.get('q') ?? '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();
  const scope = String(url.searchParams.get('scope') ?? 'all').trim().toLowerCase();

  const allUsers = listAllSiteUsers();
  const publicUsers = allUsers.filter((u) => isUserPublic(u));
  const viewerGraph = viewer ? getSocialGraphForUser(viewer.id, publicUsers) : null;

  if ((scope === 'following' || scope === 'friends' || scope === 'followers') && !viewer) {
    return json({ items: [], counts: { following: 0, followers: 0, friends: 0 } });
  }

  const courses = await getCourses({ drafts: false });

  const matched = publicUsers
    .filter((u) => {
      if (viewer && u.id === viewer.id) return false;
      if (scope === 'following' && viewerGraph && !viewerGraph.followingIds.has(u.id)) {
        return false;
      }
      if (scope === 'followers' && viewerGraph && !viewerGraph.followerIds.has(u.id)) {
        return false;
      }
      if (scope === 'friends' && viewerGraph && !viewerGraph.mutualIds.has(u.id)) {
        return false;
      }
      if (!query) return true;
      return (
        u.username.toLowerCase().includes(query) ||
        (u.displayName || '').toLowerCase().includes(query)
      );
    })
    .map((u) => {
      const stats = computeUserFullStats(u, courses);
      const isFollowing = Boolean(viewerGraph?.followingIds.has(u.id));
      const isFollower = Boolean(viewerGraph?.followerIds.has(u.id));
      const isMutual = Boolean(viewerGraph?.mutualIds.has(u.id));
      const titleId = stats.activeCosmetics.title;
      const titleDef = TITLE_MAP[titleId] ?? TITLE_MAP.none;
      return {
        username: u.username,
        displayName: u.displayName,
        bio: u.bio || '',
        avatarUrl: resolveUserAvatarUrl(u) || '',
        initial: (Array.from((u.displayName || u.username || '?').trim())[0] || '?').toUpperCase(),
        frame: stats.activeCosmetics.frame,
        title: titleId,
        titleName: titleDef.id !== 'none' ? titleDef.name : '',
        titleIcon: titleDef.id !== 'none' ? titleDef.icon : '',
        level: stats.xpSummary.level,
        rank: stats.xpSummary.rank,
        xp: stats.xpSummary.xp,
        streakCurrent: stats.streak.current,
        solvedTasks: stats.solvedTasks,
        solvedDrills: stats.solvedDrills,
        isFollowing,
        isFollower,
        isMutual,
      };
    })
    .sort((a, b) => {
      if (a.isMutual !== b.isMutual) return a.isMutual ? -1 : 1;
      if (a.isFollowing !== b.isFollowing) return a.isFollowing ? -1 : 1;
      if (b.xp !== a.xp) return b.xp - a.xp;
      return a.username.localeCompare(b.username);
    })
    .slice(0, 60);

  return json({
    items: matched,
    counts: {
      following: viewerGraph?.followingIds.size ?? 0,
      followers: viewerGraph?.followerIds.size ?? 0,
      friends: viewerGraph?.mutualIds.size ?? 0,
    },
  });
};
