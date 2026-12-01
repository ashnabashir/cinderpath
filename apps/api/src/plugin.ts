import type { FastifyPluginAsync, FastifyInstance } from 'fastify';

export const fastifyPlugin: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.log.info('Fastify plugin loaded');
};
