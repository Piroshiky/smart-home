# GitHub Pages 部署步骤

这个项目已经配置为从 `web/` 目录发布静态网页。

## 1. 初始化并提交

```powershell
git init
git branch -M main
git add .github .gitignore DEPLOY_GITHUB.md web
git commit -m "Deploy website with GitHub Pages"
```

## 2. 在 GitHub 创建仓库

在 GitHub 新建一个空仓库，例如 `smart-home`。不要勾选自动生成 README。

## 3. 连接远程仓库并推送

把下面命令里的 `你的用户名` 和 `smart-home` 换成你的真实 GitHub 用户名与仓库名：

```powershell
git remote add origin https://github.com/你的用户名/smart-home.git
git push -u origin main
```

## 4. 打开 GitHub Pages

进入仓库页面：

1. 打开 `Settings`
2. 进入 `Pages`
3. 在 `Build and deployment` 里把 `Source` 设为 `GitHub Actions`
4. 回到 `Actions` 等待 `Deploy GitHub Pages` 运行成功

成功后，网页地址通常是：

```text
https://你的用户名.github.io/smart-home/
```
