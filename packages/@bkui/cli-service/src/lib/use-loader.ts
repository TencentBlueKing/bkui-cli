/*
* Tencent is pleased to support the open source community by making
* 蓝鲸智云PaaS平台社区版 (BlueKing PaaS Community Edition) available.
*
* Copyright (C) 2021 Tencent. All rights reserved.
*
* 蓝鲸智云PaaS平台社区版 (BlueKing PaaS Community Edition) is licensed under the MIT License.
*
* License for 蓝鲸智云PaaS平台社区版 (BlueKing PaaS Community Edition):
*
* ---------------------------------------------------
* Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
* documentation files (the "Software"), to deal in the Software without restriction, including without limitation
* the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
* to permit persons to whom the Software is furnished to do so, subject to the following conditions:
*
* The above copyright notice and this permission notice shall be included in all copies or substantial portions of
* the Software.
*
* THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
* THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
* CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
* IN THE SOFTWARE.
*/
import Config from 'webpack-chain';

export type RuleTransformer = (rule: Config.Rule) => Config.Rule<Config.Module>;

export interface ISwcLoaderOptions {
  workDir: string;
  jsc?: Record<string, unknown>;
}

// loader 路径
const babelLoaderPath = require.resolve('babel-loader');
const tsLoaderPath = require.resolve('ts-loader');
const swcLoaderPath = require.resolve('swc-loader');

const tsLoaderOptions = {
  transpileOnly: true,
  happyPackMode: true,
};

// 项目未配置 browserslist 时 swc 使用的编译目标
const defaultSwcTarget = 'es2015';

/**
 * 生成 babel-loader 配置
 */
export const genBabelLoader: RuleTransformer = rule => rule
  .use('babel-loader')
  .loader(babelLoaderPath)
  .end();

/**
 * 生成 ts-loader 配置
 */
export const genTsLoader = (options?: Record<string, unknown>): RuleTransformer => rule => rule
  .use('ts-loader')
  .loader(tsLoaderPath)
  .options({
    ...tsLoaderOptions,
    ...options,
  })
  .end();

/**
 * 生成 swc-loader 配置
 * 项目配置了 browserslist 时按其作为编译目标，否则编译到 es2015
 */
export const genSwcLoader = (options: ISwcLoaderOptions): RuleTransformer => (rule) => {
  const browserslist = require('browserslist');
  // 与 webpack 一致：读取 .browserslistrc / package.json#browserslist / BROWSERSLIST 环境变量
  const targets = browserslist.loadConfig({ path: options.workDir });
  // swc 不允许同时设置 env 和 jsc.target
  const swcOptions = targets
    ? { env: { targets }, jsc: { ...options.jsc } }
    : { jsc: { target: defaultSwcTarget, ...options.jsc } };
  return rule
    .use('swc-loader')
    .loader(swcLoaderPath)
    .options(swcOptions)
    .end();
};

/**
 * 排除 node_modules
 */
export const excludeNodeModules: RuleTransformer = rule => rule.exclude
  .add(/node_modules/)
  .end();

/**
 * 串联构造 loader 过程
 */
export const loaderChain = (rule: Config.Rule, transformers: RuleTransformer[]) => (
  transformers.reduce((acc, transform) => transform(acc), rule)
);
