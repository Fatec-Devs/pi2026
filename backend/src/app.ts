import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import { connectDatabase } from './database/connection';
import { env, validateEnvironment } from './config/env';
import { errorHandler } from './middlewares/errorHandler.middleware';
import router from './routes';
import { UserModel } from './database/models/User.model';

const app = express();

app.use(cors({ origin: env.corsOrigins }));
app.use(express.json());
app.use('/api', router);
app.use(errorHandler);

async function bootstrap() {
  validateEnvironment();
  await connectDatabase();

  if (env.bootstrapAdminEmail && env.bootstrapAdminPassword) {
    const existingAdmin = await UserModel.findOne({ email: env.bootstrapAdminEmail });
    if (!existingAdmin) {
      await UserModel.create({
        name: 'Admin',
        email: env.bootstrapAdminEmail,
        passwordHash: await bcrypt.hash(env.bootstrapAdminPassword, env.bcryptSaltRounds),
        role: 'ADMIN',
        active: true,
      });
    }
  }

  const host = process.env.HOST || '127.0.0.1';
  app.listen(env.port, host, () => {
    console.log(`🚀 Servidor rodando em http://${host}:${env.port}`);
    console.log(`🌐 Acesso local: http://localhost:${env.port}`);
  });
}

bootstrap().catch((error: unknown) => {
  console.error('Backend startup failed:', error);
  process.exitCode = 1;
});
