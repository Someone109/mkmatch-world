import Link from 'next/link';
import { getRankArrayAllUsers } from '@/lib/MongoDB/userDb';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import FrostedGlassCard from '@/components/ui/frostedGlassCard';

const PAGE_SIZE = 10;

export default async function LeaderBoardPage() {
  const data = await getRankArrayAllUsers();
  // For server component, use searchParams for page, fallback to 1
  // (If you want client-side pagination, convert to client component)
  // For now, server-side, so just show first page
  const page = 1;
  const totalPages = Math.ceil(data.length / PAGE_SIZE);
  const paginated = data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <FrostedGlassCard className='pt-10'>
      <div className='max-w-3xl mx-auto py-8 pt'>
        <h1 className='text-2xl font-bold mb-6 text-center'>Leaderboard</h1>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Profile</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Rank</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.map((user, i) => (
              <TableRow key={user._id?.toString?.() ?? String(user._id)}>
                <TableCell>{(page - 1) * PAGE_SIZE + i + 1}</TableCell>
                <TableCell>
                  <Avatar>
                    <AvatarImage src={user.pfpUrl} alt={user.username} />
                    <AvatarFallback>
                      {user.username?.[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </TableCell>
                <TableCell>
                  <Link
                    href={`/profile/${user.username}`}
                    className='text-blue-600 hover:underline'
                  >
                    {user.username}
                  </Link>
                </TableCell>
                <TableCell>{user.name}</TableCell>
                <TableCell>{user.rank}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className='mt-6 flex justify-center'>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href={`?page=${Math.max(1, page - 1)}`}
                  aria-disabled={page === 1}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }).map((_, idx) => (
                <PaginationItem key={idx}>
                  <PaginationLink
                    href={`?page=${idx + 1}`}
                    isActive={page === idx + 1}
                  >
                    {idx + 1}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href={`?page=${Math.min(totalPages, page + 1)}`}
                  aria-disabled={page === totalPages}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </FrostedGlassCard>
  );
}
