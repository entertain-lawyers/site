/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Role } from '@prisma/client';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}));

vi.mock('@/modules/admin/admin-user.actions', () => ({
  createUserAction: vi.fn(),
  deleteUserAction: vi.fn(),
}));

import UsersClient, { AdminUserRow, filterUsers } from '../UsersClient';

describe('UsersClient Avatar & User List', () => {
  const usersWithGoogleAvatars: AdminUserRow[] = [
    {
      id: 'user-google-1',
      email: 'bhumipangeni49@gmail.com',
      name: 'Bhumi Pangeni',
      image: 'https://lh3.googleusercontent.com/a/ACg8ocL6VGEpLU6nEwRNI4HM5lGIq7ETnrc5oulZ2TXZKYxLcGpIdA=s96-c',
      nickname: 'bhumi',
      role: Role.USER,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-no-avatar',
      email: 'nikhilkumarchaudhary07@gmail.com',
      name: null,
      image: null,
      nickname: null,
      role: Role.USER,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'admin-1',
      email: 'admin@entertainlawyers.com',
      name: 'Chief Admin',
      image: null,
      nickname: 'chief',
      role: Role.ADMIN,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'editor-1',
      email: 'editor@entertainlawyers.com',
      name: 'Legal Editor',
      image: null,
      nickname: 'legal-ed',
      role: Role.EDITOR,
      createdAt: new Date().toISOString(),
    },
  ];

  it('renders Google profile avatar with referrerPolicy="no-referrer"', () => {
    const html = renderToStaticMarkup(
      <UsersClient initialUsers={usersWithGoogleAvatars} currentUserId="admin-user-id" />
    );

    expect(html).toContain('https://lh3.googleusercontent.com/a/ACg8ocL6VGEpLU6nEwRNI4HM5lGIq7ETnrc5oulZ2TXZKYxLcGpIdA=s96-c');
    expect(html).toContain('referrerPolicy="no-referrer"');
    expect(html).toContain('bhumipangeni49@gmail.com');
  });

  it('renders initials fallback when user has no image', () => {
    const html = renderToStaticMarkup(
      <UsersClient initialUsers={usersWithGoogleAvatars} currentUserId="admin-user-id" />
    );

    expect(html).toContain('nikhilkumarchaudhary07@gmail.com');
    // First letter of email 'n' capitalized -> 'N'
    expect(html).toContain('>N</span>');
  });

  it('renders search input and role filter buttons with counts', () => {
    const html = renderToStaticMarkup(
      <UsersClient initialUsers={usersWithGoogleAvatars} currentUserId="admin-user-id" />
    );

    expect(html).toContain('aria-label="Search users"');
    expect(html).toContain('All');
    expect(html).toContain('(4)');
    expect(html).toContain('Admin');
    expect(html).toContain('(1)');
    expect(html).toContain('Editor');
    expect(html).toContain('User');
    expect(html).toContain('(2)');
  });

  it('filters users by role and search query (name, email, nickname)', () => {
    expect(filterUsers(usersWithGoogleAvatars, '', 'ALL')).toHaveLength(4);
    expect(filterUsers(usersWithGoogleAvatars, '', Role.ADMIN).map((u) => u.id)).toEqual(['admin-1']);
    expect(filterUsers(usersWithGoogleAvatars, '', Role.EDITOR).map((u) => u.id)).toEqual(['editor-1']);
    expect(filterUsers(usersWithGoogleAvatars, '', Role.USER)).toHaveLength(2);

    expect(filterUsers(usersWithGoogleAvatars, 'bhumi', 'ALL').map((u) => u.id)).toEqual(['user-google-1']);
    expect(filterUsers(usersWithGoogleAvatars, 'LEGAL-ED', 'ALL').map((u) => u.id)).toEqual(['editor-1']);
    expect(filterUsers(usersWithGoogleAvatars, 'nikhilkumar', Role.USER).map((u) => u.id)).toEqual(['user-no-avatar']);
    expect(filterUsers(usersWithGoogleAvatars, 'nikhilkumar', Role.ADMIN)).toHaveLength(0);
  });
});
