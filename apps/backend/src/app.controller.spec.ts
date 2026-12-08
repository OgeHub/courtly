import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Welcome to Courtly API"', () => {
      expect(appController.welcome()).toBe('Welcome to Courtly API');
    });
  });
  describe('health', () => {
    it('should return "Courtly API is healthy"', () => {
      expect(appController.health()).toBe('Courtly API is healthy');
    });
  });
});
