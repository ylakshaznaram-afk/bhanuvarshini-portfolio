import 'server-only';

import { mutateDb } from './db';
import type { CollectionName, Portfolio, PortfolioLayout, Profile } from './types';
import { createId, nextOrder } from './utils';

export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message = 'That value is already taken') {
    super(message);
    this.name = 'ConflictError';
  }
}

const idPrefixes: Record<CollectionName, string> = {
  experiences: 'exp',
  projects: 'proj',
  skillCategories: 'skill',
  education: 'edu',
  certifications: 'cert',
  stats: 'stat',
};

type AnyRecord = Record<string, unknown> & { id: string; order: number };

function portfolioFor(db: { portfolios: Portfolio[] }, userId: string): Portfolio {
  const portfolio = db.portfolios.find((entry) => entry.userId === userId);
  if (!portfolio) throw new NotFoundError('No portfolio exists for this account.');
  return portfolio;
}

function touch(portfolio: Portfolio) {
  portfolio.updatedAt = new Date().toISOString();
}

export async function updateProfile(userId: string, profile: Profile): Promise<Portfolio> {
  return mutateDb((db) => {
    const portfolio = portfolioFor(db, userId);
    portfolio.profile = { ...portfolio.profile, ...profile };
    touch(portfolio);
    return portfolio;
  });
}

export async function createItem(
  userId: string,
  collection: CollectionName,
  data: Record<string, unknown>,
): Promise<AnyRecord> {
  return mutateDb((db) => {
    const portfolio = portfolioFor(db, userId);
    const list = portfolio[collection] as unknown as AnyRecord[];
    const record = {
      ...data,
      id: createId(idPrefixes[collection]),
      order: typeof data.order === 'number' ? data.order : nextOrder(list),
    } as AnyRecord;
    list.push(record);
    list.sort((a, b) => a.order - b.order);
    touch(portfolio);
    return record;
  });
}

export async function updateItem(
  userId: string,
  collection: CollectionName,
  id: string,
  data: Record<string, unknown>,
): Promise<AnyRecord> {
  return mutateDb((db) => {
    const portfolio = portfolioFor(db, userId);
    const list = portfolio[collection] as unknown as AnyRecord[];
    const index = list.findIndex((entry) => entry.id === id);
    if (index === -1) throw new NotFoundError('That item no longer exists.');
    const merged = { ...list[index], ...data, id } as AnyRecord;
    if (typeof data.order !== 'number') merged.order = list[index].order;
    list[index] = merged;
    list.sort((a, b) => a.order - b.order);
    touch(portfolio);
    return merged;
  });
}

export async function deleteItem(
  userId: string,
  collection: CollectionName,
  id: string,
): Promise<{ id: string }> {
  return mutateDb((db) => {
    const portfolio = portfolioFor(db, userId);
    const list = portfolio[collection] as unknown as AnyRecord[];
    const index = list.findIndex((entry) => entry.id === id);
    if (index === -1) throw new NotFoundError('That item no longer exists.');
    list.splice(index, 1);
    touch(portfolio);
    return { id };
  });
}

export async function reorderItems(
  userId: string,
  collection: CollectionName,
  orderedIds: string[],
): Promise<AnyRecord[]> {
  return mutateDb((db) => {
    const portfolio = portfolioFor(db, userId);
    const list = portfolio[collection] as unknown as AnyRecord[];
    const rank = new Map(orderedIds.map((id, index) => [id, index + 1]));
    list.forEach((entry) => {
      const next = rank.get(entry.id);
      if (typeof next === 'number') entry.order = next;
    });
    list.sort((a, b) => a.order - b.order);
    touch(portfolio);
    return list;
  });
}

export async function updateSettings(
  userId: string,
  input: { username: string; published: boolean; layout?: PortfolioLayout },
): Promise<Portfolio> {
  return mutateDb((db) => {
    const portfolio = portfolioFor(db, userId);
    const taken = db.portfolios.some(
      (entry) =>
        entry.userId !== userId &&
        entry.username.toLowerCase() === input.username.toLowerCase(),
    );
    if (taken) throw new ConflictError('That username is already in use.');

    const previous = portfolio.username;
    portfolio.username = input.username;
    portfolio.published = input.published;
    if (input.layout) portfolio.layout = input.layout;

    const user = db.users.find((entry) => entry.id === userId);
    if (user) user.username = input.username;
    if (db.settings.defaultUsername === previous) {
      db.settings.defaultUsername = input.username;
    }
    db.messages.forEach((message) => {
      if (message.portfolioUsername === previous) {
        message.portfolioUsername = input.username;
      }
    });

    touch(portfolio);
    return portfolio;
  });
}

/** Presents a portfolio with every collection ordered the way it renders. */
export function sortPortfolio(portfolio: Portfolio): Portfolio {
  const byOrder = <T extends { order: number }>(items: T[]) =>
    [...items].sort((a, b) => a.order - b.order);
  return {
    ...portfolio,
    stats: byOrder(portfolio.stats),
    experiences: byOrder(portfolio.experiences),
    projects: byOrder(portfolio.projects),
    skillCategories: byOrder(portfolio.skillCategories),
    education: byOrder(portfolio.education),
    certifications: byOrder(portfolio.certifications),
  };
}
