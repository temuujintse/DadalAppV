import { Module } from '@nestjs/common';
import { PasswordService } from '../auth/password.service';
import { FamiliesModule } from '../families/families.module';
import { AccountDeletionService } from './account-deletion.service';
import { UsersController } from './users.controller';
import { PhotosService } from './photos.service';
import { UsersService } from './users.service';

@Module({
  imports: [FamiliesModule],
  controllers: [UsersController],
  // PasswordService lives here (not in AuthModule) because AuthModule imports UsersModule.
  providers: [UsersService, PhotosService, AccountDeletionService, PasswordService],
  exports: [UsersService, PasswordService],
})
export class UsersModule {}
