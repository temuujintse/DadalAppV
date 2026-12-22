import { Controller, Get, NotFoundException, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Public } from '../common/decorators/auth.decorators';

/** backend/static/privacy.html — resolves the same from src/privacy (ts) and dist/privacy (js). */
export const PRIVACY_HTML_PATH = join(__dirname, '..', '..', 'static', 'privacy.html');

/**
 * Public privacy policy page for the App Store / Play listings:
 * https://family-habit-api.onrender.com/privacy (outside the /api/v1 prefix, no envelope).
 */
@ApiExcludeController()
@Controller('privacy')
export class PrivacyController {
  @Public()
  @Get()
  async privacy(@Res() res: Response): Promise<void> {
    let html: Buffer;
    try {
      html = await readFile(PRIVACY_HTML_PATH);
    } catch {
      throw new NotFoundException();
    }
    res
      .status(200)
      .type('text/html; charset=utf-8')
      .set('Cache-Control', 'public, max-age=300')
      .send(html);
  }
}
