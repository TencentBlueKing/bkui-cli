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

import {
  excludeNodeModules,
  genBabelLoader,
  genSwcLoader,
  genTsLoader,
  loaderChain,
  type RuleTransformer,
} from '../../../../lib/use-loader';
import type {
  IContext,
} from '../../../../types/type';

export const JSX_RULE_TEST = /\.m?jsx$/;
export const TSX_RULE_TEST = /\.m?tsx$/;

// 处理 js ts jsx tsx
export default (config: Config, context: IContext) => {
  const jsRule = config.module
    .rule('js')
    .test(/\.m?js$/);
  const tsRule = config.module
    .rule('ts')
    .test(/\.m?ts$/);
  const jsxRule = config.module
    .rule('jsx')
    .test(JSX_RULE_TEST);
  const tsxRule = config.module
    .rule('tsx')
    .test(TSX_RULE_TEST);

  // 是否解析 node_modules
  const commonLoaders: RuleTransformer[] = context.options.parseNodeModules
    ? []
    : [excludeNodeModules];

  // js loader
  loaderChain(jsRule, [
    ...commonLoaders,
    genSwcLoader({ workDir: context.workDir }),
  ]);

  // jsx loader
  loaderChain(jsxRule, [
    ...commonLoaders,
    genBabelLoader,
  ]);

  // ts loader
  loaderChain(tsRule, [
    ...commonLoaders,
    genSwcLoader({
      workDir: context.workDir,
      jsc: {
        parser: {
          syntax: 'typescript',
        },
      },
    }),
  ]);

  // tsx loader
  loaderChain(tsxRule, [
    ...commonLoaders,
    genBabelLoader,
    genTsLoader({
      appendTsxSuffixTo: ['\\.vue$'],
    }),
  ]);
};
