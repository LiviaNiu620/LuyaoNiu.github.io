---
permalink: /
title: ""
redirect_from:
  - /about/
  - /about.html
---
{% assign profile = site.data.profile %}
{% assign cv = site.data.cv %}
<div class="home-layout">
<aside class="profile-card" aria-label="Profile">
 <img class="profile-photo" src="{{ '/assets/images/luyao-niu.webp' | relative_url }}" alt="Luyao Niu seated outdoors among stone ruins" width="512" height="512" fetchpriority="high">
 <h1 class="profile-name">Luyao Niu</h1>
 <p class="profile-role"><span lang="en">PhD Student</span><span lang="zh">博士研究生</span></p>
 <ul class="profile-facts">
  <li>{% include icon.html name="school" %}<span lang="en">University of Southern California</span><span lang="zh">南加州大学</span></li>
  <li>{% include icon.html name="pin" %}<span lang="en">Los Angeles, CA</span><span lang="zh">美国 · 洛杉矶</span></li>
 </ul>
 <nav class="profile-links" aria-label="Contact and profiles">
  <a href="mailto:{{ site.author.email }}" aria-label="Email: {{ site.author.email }}">{% include icon.html name="mail" %}<span class="link-label">Email</span><span class="tip" aria-hidden="true"><strong><span lang="en">Email</span><span lang="zh">邮箱</span></strong><span class="tip-detail"><span lang="en">{{ site.author.email }}</span><span lang="zh">{{ site.author.email }}</span></span></span></a>
  <a href="{{ site.author.googlescholar }}" aria-label="Google Scholar: Publications &amp; citations">{% include icon.html name="scholar" %}<span class="link-label">Scholar</span><span class="tip" aria-hidden="true"><strong><span lang="en">Google Scholar</span><span lang="zh">谷歌学术</span></strong><span class="tip-detail"><span lang="en">Publications &amp; citations</span><span lang="zh">论文与引用</span></span></span></a>
  <a href="{{ site.author.orcid }}" aria-label="ORCID: {{ site.author.orcid | split: '/' | last }}">{% include icon.html name="orcid" %}<span class="link-label">ORCID</span><span class="tip" aria-hidden="true"><strong><span lang="en">ORCID</span><span lang="zh">ORCID</span></strong><span class="tip-detail"><span lang="en">{{ site.author.orcid | split: '/' | last }}</span><span lang="zh">{{ site.author.orcid | split: '/' | last }}</span></span></span></a>
  <a href="https://github.com/{{ site.author.github }}" aria-label="GitHub: @{{ site.author.github }}">{% include icon.html name="github" %}<span class="link-label">GitHub</span><span class="tip" aria-hidden="true"><strong><span lang="en">GitHub</span><span lang="zh">GitHub</span></strong><span class="tip-detail"><span lang="en">@{{ site.author.github }}</span><span lang="zh">@{{ site.author.github }}</span></span></span></a>
  {% if site.author.linkedin %}<a href="https://www.linkedin.com/in/{{ site.author.linkedin }}/" aria-label="LinkedIn: Professional profile">{% include icon.html name="linkedin" %}<span class="link-label">LinkedIn</span><span class="tip" aria-hidden="true"><strong><span lang="en">LinkedIn</span><span lang="zh">LinkedIn</span></strong><span class="tip-detail"><span lang="en">Professional profile</span><span lang="zh">职业主页</span></span></span></a>{% endif %}
  <a href="{{ site.author.researchgate }}" aria-label="ResearchGate: Research profile">{% include icon.html name="rg" %}<span class="link-label">ResearchGate</span><span class="tip" aria-hidden="true"><strong><span lang="en">ResearchGate</span><span lang="zh">ResearchGate</span></strong><span class="tip-detail"><span lang="en">Research profile</span><span lang="zh">研究主页</span></span></span></a>
  {% if site.author.cv %}<a href="{{ site.author.cv | relative_url }}" aria-label="CV: Download PDF">{% include icon.html name="file" %}<span class="link-label">CV</span><span class="tip" aria-hidden="true"><strong><span lang="en">CV</span><span lang="zh">简历</span></strong><span class="tip-detail"><span lang="en">Download PDF</span><span lang="zh">下载 PDF</span></span></span></a>{% endif %}
 </nav>
 <section class="profile-interests" aria-labelledby="interests-title">
  <h2 id="interests-title"><span lang="en">Research interests</span><span lang="zh">研究兴趣</span></h2>
  <ul>{% for item in profile.research %}<li><a href="#{{ item.id }}"><span lang="en">{{ item.en }}</span><span lang="zh">{{ item.zh }}</span></a></li>{% endfor %}</ul>
 </section>
</aside>

<div class="home-main">
 <section class="home-section" id="about" aria-labelledby="about-title">
  <h2 id="about-title"><span lang="en">About</span><span lang="zh">关于我</span></h2>
  <p><span lang="en">I am a PhD student in Intelligent Transportation Systems at the <a href="https://www.usc.edu/">University of Southern California</a>, advised by Prof. <a href="https://viterbi.usc.edu/directory/faculty/Li/Ruolin">Ruolin Li</a> in the <a href="https://ruolinli.me/">SIAS Lab</a>.</span><span lang="zh">我是<a href="https://www.usc.edu/">南加州大学</a>智能交通系统方向的博士研究生，师从 <a href="https://viterbi.usc.edu/directory/faculty/Li/Ruolin">Ruolin Li</a> 教授，就读于 <a href="https://ruolinli.me/">SIAS Lab</a>。</span></p>
  <p><span lang="en">{{ profile.bio.en }}</span><span lang="zh">{{ profile.bio.zh }}</span></p>
  <p><span lang="en">Previously, I studied Smart City &amp; Big Data at <a href="https://www.pku.edu.cn/">Peking University</a>, following a B.Eng. in Traffic Engineering at <a href="https://en.bjtu.edu.cn/">Beijing Jiaotong University</a>.</span><span lang="zh">此前，我在<a href="https://www.pku.edu.cn/">北京大学</a>学习智慧城市与大数据，本科就读于<a href="https://www.bjtu.edu.cn/">北京交通大学</a>交通工程专业，辅修金融学。</span></p>
 </section>

 <section class="home-section" id="news" aria-labelledby="news-title">
  <h2 id="news-title"><span lang="en">News</span><span lang="zh">近期动态</span></h2>
  <ol class="news-list">{% for news in profile.news %}<li><time datetime="{{ news.date | replace: '.', '-' }}">{{ news.date }}</time><p><span lang="en">{% if news.en contains '<a ' %}{{ news.en }}{% else %}<a class="news-link" href="{{ news.url | relative_url }}">{{ news.en }}</a>{% endif %}</span></p></li>{% endfor %}</ol>
 </section>

<section class="home-part" id="research" aria-labelledby="research-part-title">
  <div class="home-part-head"><h2 id="research-part-title">Research</h2><a class="text-link" href="{{ '/projects/' | relative_url }}">Open page{% include icon.html name="arrow" %}</a></div>
  {% include sections/research.html home=true %}
 </section>

 <section class="home-part" id="publications" aria-labelledby="publications-part-title">
  <div class="home-part-head"><h2 id="publications-part-title">Publications &amp; talks</h2><a class="text-link" href="{{ '/publications/' | relative_url }}">Open page{% include icon.html name="arrow" %}</a></div>
  {% include sections/publications.html home=true %}
 </section>

 <section class="home-part" id="cv" aria-labelledby="cv-part-title">
  <div class="home-part-head"><h2 id="cv-part-title">CV</h2><a class="text-link" href="{{ '/cv/' | relative_url }}">Open page{% include icon.html name="arrow" %}</a></div>
  {% include sections/cv.html home=true %}
 </section>

</div>
</div>
