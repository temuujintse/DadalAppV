import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { TransactionsQueryDto } from '../../gamification/dto/gamification.dto';
import { ListCompletionsQueryDto } from '../../habits/dto/habit.dto';
import { PetHistoryQueryDto } from '../../pets/dto/pet.dto';
import { MAX_PAGE, PaginationQueryDto } from './paginated';

const DTOS = [
  PaginationQueryDto,
  ListCompletionsQueryDto,
  TransactionsQueryDto,
  PetHistoryQueryDto,
];

async function errorsFor(cls: (typeof DTOS)[number], query: Record<string, string>) {
  const errors = await validate(plainToInstance(cls, query), { whitelist: true });
  return errors.map((e) => e.property);
}

describe('pagination query DTOs', () => {
  it.each(DTOS.map((d) => [d.name, d] as const))(
    '%s rejects a page past MAX_PAGE (huge OFFSET used to end in a 500)',
    async (_name, cls) => {
      expect(await errorsFor(cls, { page: '1e300' })).toEqual(['page']);
      expect(await errorsFor(cls, { page: String(MAX_PAGE + 1) })).toEqual(['page']);
      expect(await errorsFor(cls, { page: String(MAX_PAGE) })).toEqual([]);
    },
  );

  it('keeps each endpoint’s default limit and the shared limit cap', async () => {
    expect(plainToInstance(PaginationQueryDto, {}).limit).toBe(20);
    expect(plainToInstance(ListCompletionsQueryDto, {}).limit).toBe(30);
    expect(plainToInstance(TransactionsQueryDto, {}).limit).toBe(30);
    expect(plainToInstance(PetHistoryQueryDto, {}).limit).toBe(20);
    expect(await errorsFor(ListCompletionsQueryDto, { limit: '101' })).toEqual(['limit']);
  });
});
