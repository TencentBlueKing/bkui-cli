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

import type { Compiler, RuleSetRule } from 'webpack';
import Config from 'webpack-chain';

import { JSX_RULE_TEST, TSX_RULE_TEST } from '../module/js-ts';

const PLUGIN_NAME = 'BkCliLoaderThreadsPlugin';
const THREADED_RULE_TESTS = new Set<RegExp>([JSX_RULE_TEST, TSX_RULE_TEST]);

type RuleEntry = undefined | null | false | '' | 0 | RuleSetRule | '...';

const isRuleObject = (rule: RuleEntry): rule is RuleSetRule => (
  Boolean(rule) && typeof rule === 'object'
);

const isThreadedRule = (rule: RuleSetRule): boolean => (
  rule.test instanceof RegExp
  && THREADED_RULE_TESTS.has(rule.test)
  && Boolean(rule.loader || rule.use)
);

const isThreadsEnabled = (compiler: Compiler): boolean => {
  const threads = compiler.options.experiments?.threads;
  if (!threads) {
    return false;
  }
  return typeof threads !== 'object' || threads.max !== 0;
};

/**
 * 为规则树配置 rule.threads：
 * - 独立 JSX/TSX 规则（babel-loader / ts-loader）开启 worker_threads 并发
 * - 其余带 loader 的规则显式标记 threads: false，避免 LoaderThreadsPlugin.warmThread
 *   将 vue-loader / swc-loader / sass-loader 等主线程或原生模块预加载进 worker 线程
 * - 保留用户已显式声明 rule.threads 的规则，不触碰无 loader 的元信息规则
 */
const applyThreadsToRules = (rules: readonly RuleEntry[]) => {
  for (const rule of rules) {
    if (!isRuleObject(rule) || rule.threads !== undefined) {
      continue;
    }
    if (isThreadedRule(rule)) {
      rule.threads = true;
      continue;
    }
    if (rule.rules) {
      applyThreadsToRules(rule.rules);
    }
    if (rule.oneOf) {
      applyThreadsToRules(rule.oneOf);
    }
    if (rule.loader || rule.use) {
      rule.threads = false;
    }
  }
};

/**
 * 在所有插件的 apply()（包含 VueLoaderPlugin 对 module.rules 的私有 RuleSetCompiler 编译与克隆）
 * 完成后，再向最终 rules 写入 rule.threads，避免 vue-loader 私有 RuleSetCompiler 报未知属性错误。
 */
export class LoaderThreadsRulePlugin {
  apply(compiler: Compiler) {
    compiler.hooks.environment.tap(PLUGIN_NAME, () => {
      if (!isThreadsEnabled(compiler)) {
        return;
      }
      applyThreadsToRules(compiler.options.module.rules);
    });
  }
}

export default (config: Config) => {
  config.plugin('loader-threads').use(LoaderThreadsRulePlugin);
};
