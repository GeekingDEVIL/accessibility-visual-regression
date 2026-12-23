# Everything CI runs, runnable locally. The visual baselines were produced by Chromium from Playwright 1.63;
# `make docker-update` regenerates them inside that exact image when the host renders differently.
SHELL := /bin/bash
IMAGE ?= accessibility-visual-regression

.PHONY: install lint typecheck test a11y visual update report serve docker-build docker-test docker-update clean

install:
	npm ci --no-audit --no-fund
	npx playwright install --with-deps chromium

lint:
	npm run lint

typecheck:
	npm run typecheck

## the whole suite: a11y project plus the four visual projects
test:
	npx playwright test

a11y:
	npx playwright test --project=a11y

visual:
	npx playwright test --project='visual-*'

## regenerate baselines on this machine (prefer docker-update for CI-identical pixels)
update:
	npx playwright test --project='visual-*' --update-snapshots

## out/site: axe summary + Playwright report, what GitHub Pages publishes
report:
	node tools/a11y-report.mjs

serve:
	node tools/serve.mjs 4173

docker-build:
	docker build -t $(IMAGE) .

docker-test: docker-build
	docker run --rm -v "$$PWD/out:/app/out" -v "$$PWD/playwright-report:/app/playwright-report" $(IMAGE)

docker-update: docker-build
	docker run --rm -v "$$PWD/tests:/app/tests" $(IMAGE) npx playwright test --project='visual-*' --update-snapshots

clean:
	rm -rf out playwright-report test-results
